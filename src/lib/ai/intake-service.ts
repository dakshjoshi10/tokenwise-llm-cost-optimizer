import { NextRequest, NextResponse } from "next/server";
import {
  DEFAULT_IP_RPM_LIMIT,
  DEFAULT_MAX_CONCURRENT_REQUESTS,
  MAX_COMPLETION_TOKENS,
  BUDGET_KEY_TTL_SECONDS,
  type AtomicRedisStore,
  buildDailyBudgetKey,
  computeActualMicrodollars,
  createUpstashRedisStore,
  estimateConservativeReservationMicrodollars,
  hashClientIp,
  resolveDailyCapMicrodollars,
} from "@/lib/ai/budget-guard";
import {
  GROQ_INTAKE_JSON_SCHEMA,
  IntakeRequestSchema,
  RawAiIntakeResponseSchema,
  normalizeExtractedWorkloads,
} from "@/lib/ai/intake-schema";
import {
  DEFAULT_GROQ_INTAKE_MODEL,
  buildIntakeSystemPrompt,
  buildIntakeUserPrompt,
} from "@/lib/ai/prompts";

export const GROQ_CHAT_COMPLETIONS_URL =
  "https://api.groq.com/openai/v1/chat/completions" as const;
export const INTAKE_TIMEOUT_MS = 8_000 as const;

export interface IntakeRouteDeps {
  fetchImpl?: typeof fetch;
  redisStore?: AtomicRedisStore | null;
  env?: Record<string, string | undefined>;
  now?: () => Date;
}

interface GroqCompletionPayload {
  choices?: Array<{
    message?: {
      content?: string | null;
      refusal?: string | null;
    };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
  };
}

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}

function isAiConfigured(
  env: Record<string, string | undefined>,
  hasInjectedRedis: boolean,
): boolean {
  const groqKey = env.GROQ_API_KEY?.trim();
  const redisUrl = env.UPSTASH_REDIS_REST_URL?.trim();
  const redisToken = env.UPSTASH_REDIS_REST_TOKEN?.trim();
  return Boolean(groqKey && (hasInjectedRedis || (redisUrl && redisToken)));
}

export async function handleIntakeStatus(
  deps: IntakeRouteDeps = {},
): Promise<NextResponse> {
  const env = deps.env ?? process.env;
  const model = env.GROQ_MODEL?.trim() || DEFAULT_GROQ_INTAKE_MODEL;
  const configured = isAiConfigured(env, Boolean(deps.redisStore));

  return NextResponse.json(
    {
      aiEnabled: configured,
      provider: "groq",
      model,
      reason: configured
        ? "AI plain-English extraction is enabled with atomic daily spend protection."
        : "Live AI extraction requires GROQ_API_KEY and Upstash Redis budget credentials. Manual workload entry remains fully operational.",
    },
    { status: 200 },
  );
}

export async function handleIntakePost(
  request: NextRequest,
  deps: IntakeRouteDeps = {},
): Promise<NextResponse> {
  const env = deps.env ?? process.env;
  const fetchImpl = deps.fetchImpl ?? fetch;
  const now = deps.now ?? (() => new Date());
  const modelId = env.GROQ_MODEL?.trim() || DEFAULT_GROQ_INTAKE_MODEL;

  const groqKey = env.GROQ_API_KEY?.trim();
  const redisUrl = env.UPSTASH_REDIS_REST_URL?.trim();
  const redisToken = env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (!groqKey || (!deps.redisStore && (!redisUrl || !redisToken))) {
    return NextResponse.json(
      {
        code: "AI_SERVICE_UNAVAILABLE",
        error:
          "Live AI extraction is disabled because GROQ_API_KEY or shared Redis budget storage is not configured. Please use manual workload entry.",
      },
      { status: 503 },
    );
  }

  let bodyJson: unknown;
  try {
    bodyJson = await request.json();
  } catch {
    return NextResponse.json(
      { code: "INVALID_REQUEST", error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  const parsedInput = IntakeRequestSchema.safeParse(bodyJson);
  if (!parsedInput.success) {
    return NextResponse.json(
      {
        code: "INVALID_REQUEST",
        error:
          parsedInput.error.issues[0]?.message ??
          "Invalid workload description.",
      },
      { status: 400 },
    );
  }

  const redisStore =
    deps.redisStore ?? createUpstashRedisStore(redisUrl!, redisToken!);

  const currentNow = now();
  const ipHash = hashClientIp(getClientIp(request));
  const minuteBucket = Math.floor(currentNow.getTime() / 60_000);
  const rateLimitKey = `tokenwise:rl:ip:${ipHash}:${minuteBucket}`;
  const maxRpm =
    Number(env.LLM_IP_RPM_LIMIT ?? DEFAULT_IP_RPM_LIMIT) || DEFAULT_IP_RPM_LIMIT;

  try {
    const rate = await redisStore.checkRateLimit({
      key: rateLimitKey,
      limit: maxRpm,
      windowSeconds: 65,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        {
          code: "RATE_LIMITED",
          error:
            "Too many AI extraction requests from your connection. Please wait a minute or continue with manual workload entry.",
        },
        { status: 429, headers: { "Retry-After": "60" } },
      );
    }
  } catch {
    return NextResponse.json(
      {
        code: "BUDGET_STORE_UNAVAILABLE",
        error:
          "Unable to verify rate limit and daily budget guard safely. Live AI request blocked; please enter workloads manually.",
      },
      { status: 503 },
    );
  }

  const concurrencyKey = "tokenwise:llm:inflight";
  const maxConcurrent =
    Number(
      env.LLM_MAX_CONCURRENT_REQUESTS ?? DEFAULT_MAX_CONCURRENT_REQUESTS,
    ) || DEFAULT_MAX_CONCURRENT_REQUESTS;

  let concurrencyAcquired = false;
  try {
    let lease: { acquired: boolean; current: number };
    let reservation: { allowed: boolean; currentMicrodollars: number };
    const budgetKey = buildDailyBudgetKey(currentNow);
    const capMicrodollars = resolveDailyCapMicrodollars(
      env.LLM_DAILY_SPEND_CAP_USD,
    );
    const reserveMicrodollars =
      estimateConservativeReservationMicrodollars(modelId);

    try {
      lease = await redisStore.acquireConcurrency({
        key: concurrencyKey,
        maxConcurrent,
        ttlSeconds: 20,
      });
    } catch {
      return NextResponse.json(
        {
          code: "BUDGET_STORE_UNAVAILABLE",
          error:
            "Unable to verify AI concurrency limit safely. Live AI request blocked; please enter workloads manually.",
        },
        { status: 503 },
      );
    }

    if (!lease.acquired) {
      return NextResponse.json(
        {
          code: "CONCURRENCY_LIMIT",
          error:
            "AI extraction is currently busy handling concurrent requests. Please retry in a few seconds or enter workloads manually.",
        },
        { status: 429 },
      );
    }
    concurrencyAcquired = true;

    try {
      reservation = await redisStore.reserveBudget({
        key: budgetKey,
        reserveMicrodollars,
        capMicrodollars,
        ttlSeconds: BUDGET_KEY_TTL_SECONDS,
      });
    } catch {
      return NextResponse.json(
        {
          code: "BUDGET_STORE_UNAVAILABLE",
          error:
            "Unable to verify daily AI budget guard safely. Live AI request blocked; please enter workloads manually.",
        },
        { status: 503 },
      );
    }

    if (!reservation.allowed) {
      return NextResponse.json(
        {
          code: "DAILY_BUDGET_EXHAUSTED",
          error:
            "Daily TokenWise AI extraction budget ($5.00/day safety limit) has been reached. Manual workload entry remains unlimited and free.",
        },
        { status: 429 },
      );
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), INTAKE_TIMEOUT_MS);

    let groqResponse: Response;
    try {
      groqResponse = await fetchImpl(GROQ_CHAT_COMPLETIONS_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${groqKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: modelId,
          temperature: 0,
          max_completion_tokens: MAX_COMPLETION_TOKENS,
          ...(modelId.startsWith("openai/gpt-oss-")
            ? { reasoning_effort: "low" }
            : {}),
          messages: [
            { role: "system", content: buildIntakeSystemPrompt() },
            {
              role: "user",
              content: buildIntakeUserPrompt(parsedInput.data.description),
            },
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "tokenwise_workload_intake",
              strict: false,
              schema: GROQ_INTAKE_JSON_SCHEMA,
            },
          },
        }),
        signal: controller.signal,
      });
    } catch (error) {
      const isAbort = error instanceof Error && error.name === "AbortError";
      return NextResponse.json(
        {
          code: isAbort ? "PROVIDER_TIMEOUT" : "PROVIDER_UNREACHABLE",
          error: isAbort
            ? "AI extraction timed out after 8 seconds. Please switch to manual workload entry or refine your description."
            : "AI provider could not be reached. Please continue with manual workload entry.",
        },
        { status: 504 },
      );
    } finally {
      clearTimeout(timer);
    }

    if (!groqResponse.ok) {
      return NextResponse.json(
        {
          code: "PROVIDER_ERROR",
          error: `AI provider returned status ${groqResponse.status}. Please enter workloads manually.`,
        },
        { status: 502 },
      );
    }

    const groqPayload = (await groqResponse.json()) as GroqCompletionPayload;

    const promptTokens = groqPayload.usage?.prompt_tokens;
    const completionTokens = groqPayload.usage?.completion_tokens;
    if (
      typeof promptTokens === "number" &&
      typeof completionTokens === "number"
    ) {
      const actualMicrodollars = computeActualMicrodollars(
        modelId,
        promptTokens,
        completionTokens,
      );
      if (actualMicrodollars !== null) {
        await redisStore
          .reconcileBudget({
            key: budgetKey,
            reservedMicrodollars: reserveMicrodollars,
            actualMicrodollars,
          })
          .catch(() => {
            // Retain conservative reservation if reconcile call fails
          });
      }
    }

    const message = groqPayload.choices?.[0]?.message;
    if (!message || message.refusal || !message.content) {
      return NextResponse.json(
        {
          code: "EMPTY_OR_REFUSED_OUTPUT",
          error:
            "The AI model could not extract workloads from that text. Please use manual workload entry.",
        },
        { status: 422 },
      );
    }

    let rawParsedContent: unknown;
    try {
      rawParsedContent = JSON.parse(message.content);
    } catch {
      return NextResponse.json(
        {
          code: "MALFORMED_AI_JSON",
          error:
            "The AI response was not valid JSON. Your existing workloads are preserved — please enter details manually.",
        },
        { status: 422 },
      );
    }

    const validatedAi = RawAiIntakeResponseSchema.safeParse(rawParsedContent);
    if (!validatedAi.success) {
      return NextResponse.json(
        {
          code: "INVALID_AI_SCHEMA",
          error:
            "The AI response failed strict schema validation. Please use manual workload entry.",
        },
        { status: 422 },
      );
    }

    const drafts = normalizeExtractedWorkloads(validatedAi.data);

    return NextResponse.json(
      {
        provider: "groq",
        model: modelId,
        drafts,
        overallNotes: validatedAi.data.overallNotes,
        requiresUserReview: true,
      },
      { status: 200 },
    );
  } finally {
    if (concurrencyAcquired) {
      await redisStore.releaseConcurrency({ key: concurrencyKey }).catch(() => {
        // Auto-expires via 20s TTL
      });
    }
  }
}
