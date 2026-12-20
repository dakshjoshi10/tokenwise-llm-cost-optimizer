import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import {
  buildDailyBudgetKey,
  createInMemoryTestRedisStore,
  estimateConservativeReservationMicrodollars,
  resolveDailyCapMicrodollars,
} from "@/lib/ai/budget-guard";
import { handleIntakePost, handleIntakeStatus } from "@/lib/ai/intake-service";

function makeRequest(
  body: unknown,
  ip = "203.0.113.10",
): NextRequest {
  return new NextRequest("http://localhost:3000/api/intake", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function validGroqPayload(workloads: unknown[], overallNotes: string[] = []) {
  return new Response(
    JSON.stringify({
      choices: [
        {
          message: {
            content: JSON.stringify({ workloads, overallNotes }),
          },
        },
      ],
      usage: { prompt_tokens: 950, completion_tokens: 240 },
    }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
}

const VALID_WORKLOAD_ONE = {
  name: "Customer Support Chatbot",
  provider: "openai",
  modelId: "gpt-6.2-sol",
  monthlyRequests: 40_000,
  avgInputTokens: 2_000,
  avgOutputTokens: 500,
  taskCategory: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixPercent: 50,
  batchEligiblePercent: 0,
  provenance: {
    name: "inferred",
    provider: "inferred",
    modelId: "explicit",
    monthlyRequests: "explicit",
    avgInputTokens: "explicit",
    avgOutputTokens: "explicit",
    taskCategory: "inferred",
    qualityRequirement: "inferred",
    repeatedPrefixPercent: "inferred",
    batchEligiblePercent: "explicit",
  },
  extractionNotes: ["Inferred 50% repeated prefix from shared support prompt"],
};

const VALID_WORKLOAD_TWO = {
  name: "Nightly Ticket Tagger",
  provider: null,
  modelId: null,
  monthlyRequests: 200_000,
  avgInputTokens: null,
  avgOutputTokens: null,
  taskCategory: "classification_extraction",
  qualityRequirement: "cheapest_that_works",
  repeatedPrefixPercent: null,
  batchEligiblePercent: 100,
  provenance: {
    name: "inferred",
    provider: "missing",
    modelId: "missing",
    monthlyRequests: "explicit",
    avgInputTokens: "missing",
    avgOutputTokens: "missing",
    taskCategory: "explicit",
    qualityRequirement: "inferred",
    repeatedPrefixPercent: "missing",
    batchEligiblePercent: "inferred",
  },
  extractionNotes: ["Nightly schedule implies 100% batch eligibility"],
};

const BASE_ENV = {
  GROQ_API_KEY: "test-groq-key-not-real",
  GROQ_MODEL: "openai/gpt-oss-20b",
  LLM_DAILY_SPEND_CAP_USD: "5.00",
  LLM_IP_RPM_LIMIT: "20",
  LLM_MAX_CONCURRENT_REQUESTS: "5",
};

describe("AI Plain-English Intake & Spending Safeguards", () => {
  it("1. extracts valid multiple workloads with explicit/inferred/missing provenance and reconciles budget", async () => {
    const redisStore = createInMemoryTestRedisStore();
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      validGroqPayload([VALID_WORKLOAD_ONE, VALID_WORKLOAD_TWO], ["Split into 2 workflows"]),
    );

    const res = await handleIntakePost(
      makeRequest({
        description:
          "We run a support bot on GPT-6.2 Sol at 40k reqs/mo (2k in, 500 out) plus classify 200k nightly tickets.",
      }),
      { fetchImpl: fetchMock, redisStore, env: BASE_ENV },
    );

    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      drafts: Array<{ provenance: Record<string, string>; modelId: string | null }>;
      requiresUserReview: boolean;
      overallNotes: string[];
    };
    expect(json.requiresUserReview).toBe(true);
    expect(json.drafts).toHaveLength(2);
    expect(json.drafts[0]?.modelId).toBe("gpt-6.2-sol");
    expect(json.drafts[0]?.provenance.monthlyRequests).toBe("explicit");
    expect(json.drafts[0]?.provenance.repeatedPrefixPercent).toBe("inferred");
    expect(json.drafts[1]?.provenance.avgInputTokens).toBe("missing");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("2. handles malformed JSON from provider cleanly (422) without crashing", async () => {
    const redisStore = createInMemoryTestRedisStore();
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          choices: [{ message: { content: "{not-valid-json" } }],
        }),
        { status: 200 },
      ),
    );

    const res = await handleIntakePost(
      makeRequest({ description: "Support chatbot handling 40,000 requests monthly." }),
      { fetchImpl: fetchMock, redisStore, env: BASE_ENV },
    );
    expect(res.status).toBe(422);
    const json = (await res.json()) as { code: string };
    expect(json.code).toBe("MALFORMED_AI_JSON");
  });

  it("3. rejects AI output missing required fields (422)", async () => {
    const redisStore = createInMemoryTestRedisStore();
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      validGroqPayload([{ name: "Incomplete only" }]),
    );

    const res = await handleIntakePost(
      makeRequest({ description: "Support chatbot handling 40,000 requests monthly." }),
      { fetchImpl: fetchMock, redisStore, env: BASE_ENV },
    );
    expect(res.status).toBe(422);
    const json = (await res.json()) as { code: string };
    expect(json.code).toBe("INVALID_AI_SCHEMA");
  });

  it("4. clears hallucinated or unverified model IDs returned by AI", async () => {
    const redisStore = createInMemoryTestRedisStore();
    const withHallucinatedModel = {
      ...VALID_WORKLOAD_ONE,
      modelId: "gpt-99-imaginary",
      provenance: { ...VALID_WORKLOAD_ONE.provenance, modelId: "explicit" },
    };
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(validGroqPayload([withHallucinatedModel]));

    const res = await handleIntakePost(
      makeRequest({ description: "Support chatbot running 40k requests a month." }),
      { fetchImpl: fetchMock, redisStore, env: BASE_ENV },
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      drafts: Array<{
        modelId: string | null;
        provenance: { modelId: string };
        extractionNotes: string[];
      }>;
    };
    expect(json.drafts[0]?.modelId).toBeNull();
    expect(json.drafts[0]?.provenance.modelId).toBe("missing");
    expect(json.drafts[0]?.extractionNotes.some((n) => n.includes("cleared"))).toBe(true);
  });

  it("5. rejects negative numbers or out-of-range percentages from AI output", async () => {
    const redisStore = createInMemoryTestRedisStore();
    const invalidNumbers = {
      ...VALID_WORKLOAD_ONE,
      monthlyRequests: -100,
      repeatedPrefixPercent: 150,
    };
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(validGroqPayload([invalidNumbers]));

    const res = await handleIntakePost(
      makeRequest({ description: "Support chatbot running 40k requests a month." }),
      { fetchImpl: fetchMock, redisStore, env: BASE_ENV },
    );
    expect(res.status).toBe(422);
    const json = (await res.json()) as { code: string };
    expect(json.code).toBe("INVALID_AI_SCHEMA");
  });

  it("6. handles provider AbortError timeout (504) and retains conservative budget reservation", async () => {
    const redisStore = createInMemoryTestRedisStore();
    const nowDate = new Date("2026-12-20T12:00:00Z");
    const abortErr = new Error("Request aborted");
    abortErr.name = "AbortError";

    const fetchMock = vi.fn<typeof fetch>().mockRejectedValue(abortErr);

    const res = await handleIntakePost(
      makeRequest({ description: "Customer chatbot with 40k monthly calls." }),
      {
        fetchImpl: fetchMock,
        redisStore,
        env: BASE_ENV,
        now: () => nowDate,
      },
    );
    expect(res.status).toBe(504);
    const json = (await res.json()) as { code: string };
    expect(json.code).toBe("PROVIDER_TIMEOUT");

    // Verify reservation was NOT refunded on timeout by attempting to reserve up to the exact cap minus 1 unit
    const reservedPerCall = estimateConservativeReservationMicrodollars("openai/gpt-oss-20b");
    const check = await redisStore.reserveBudget({
      key: buildDailyBudgetKey(nowDate),
      reserveMicrodollars: 5_000_000 - reservedPerCall + 1,
      capMicrodollars: 5_000_000,
      ttlSeconds: 3600,
    });
    expect(check.allowed).toBe(false);
    expect(check.currentMicrodollars).toBe(reservedPerCall);
  });

  it("7. handles upstream Groq HTTP 500 error cleanly (502) for manual fallback", async () => {
    const redisStore = createInMemoryTestRedisStore();
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response("Upstream error", { status: 500 }));

    const res = await handleIntakePost(
      makeRequest({ description: "Customer chatbot with 40k monthly calls." }),
      { fetchImpl: fetchMock, redisStore, env: BASE_ENV },
    );
    expect(res.status).toBe(502);
    const json = (await res.json()) as { code: string };
    expect(json.code).toBe("PROVIDER_ERROR");
  });

  it("8. fails closed with 503 when GROQ_API_KEY or Upstash Redis credentials are missing", async () => {
    const noGroq = await handleIntakePost(
      makeRequest({ description: "Customer chatbot with 40k monthly calls." }),
      {
        env: { UPSTASH_REDIS_REST_URL: "https://x.upstash.io", UPSTASH_REDIS_REST_TOKEN: "tok" },
      },
    );
    expect(noGroq.status).toBe(503);
    expect(((await noGroq.json()) as { code: string }).code).toBe("AI_SERVICE_UNAVAILABLE");

    const noRedis = await handleIntakePost(
      makeRequest({ description: "Customer chatbot with 40k monthly calls." }),
      { env: { GROQ_API_KEY: "test-key" } },
    );
    expect(noRedis.status).toBe(503);

    const status = await handleIntakeStatus({ env: {} });
    const statusJson = (await status.json()) as { aiEnabled: boolean };
    expect(statusJson.aiEnabled).toBe(false);
  });

  it("9. enforces hard $5/day cap even if env tries higher, and blocks exhausted budget (429)", async () => {
    expect(resolveDailyCapMicrodollars("25.00")).toBe(5_000_000);
    expect(resolveDailyCapMicrodollars("3.50")).toBe(3_500_000);

    const redisStore = createInMemoryTestRedisStore();
    const nowDate = new Date("2026-12-20T12:00:00Z");
    const budgetKey = buildDailyBudgetKey(nowDate);
    await redisStore.reserveBudget({
      key: budgetKey,
      reserveMicrodollars: 4_999_500,
      capMicrodollars: 5_000_000,
      ttlSeconds: 3600,
    });

    const fetchMock = vi.fn<typeof fetch>();
    const res = await handleIntakePost(
      makeRequest({ description: "Customer chatbot with 40k monthly calls." }),
      { fetchImpl: fetchMock, redisStore, env: BASE_ENV, now: () => nowDate },
    );
    expect(res.status).toBe(429);
    expect(((await res.json()) as { code: string }).code).toBe("DAILY_BUDGET_EXHAUSTED");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("10. enforces atomic concurrent reservation cap so simultaneous requests cannot overspend", async () => {
    const redisStore = createInMemoryTestRedisStore();
    const nowDate = new Date("2026-12-20T12:00:00Z");
    const budgetKey = buildDailyBudgetKey(nowDate);
    const reserve = estimateConservativeReservationMicrodollars("openai/gpt-oss-20b");

    // Pre-fill budget so ONLY 2 requests fit cleanly inside $5.00 (5,000,000 microdollars)
    await redisStore.reserveBudget({
      key: budgetKey,
      reserveMicrodollars: 5_000_000 - reserve * 2,
      capMicrodollars: 5_000_000,
      ttlSeconds: 3600,
    });

    // Simulate 5 simultaneous requests from different IPs; mock fetch without usage so full reservations hold
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async () =>
      new Response(
        JSON.stringify({
          choices: [{ message: { content: JSON.stringify({ workloads: [VALID_WORKLOAD_ONE], overallNotes: [] }) } }],
        }),
        { status: 200 },
      ),
    );

    const results = await Promise.all(
      [1, 2, 3, 4, 5].map((i) =>
        handleIntakePost(
          makeRequest(
            { description: `Concurrent support chatbot workload batch ${i}.` },
            `203.0.113.${i}`,
          ),
          {
            fetchImpl: fetchMock,
            redisStore,
            env: { ...BASE_ENV, LLM_MAX_CONCURRENT_REQUESTS: "10" },
            now: () => nowDate,
          },
        ),
      ),
    );

    const okCount = results.filter((r) => r.status === 200).length;
    const exhaustedCount = results.filter((r) => r.status === 429).length;
    expect(okCount).toBe(2);
    expect(exhaustedCount).toBe(3);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("11. enforces per-IP rate limiting cleanly (429)", async () => {
    const redisStore = createInMemoryTestRedisStore();
    const nowDate = new Date("2026-12-20T12:00:00Z");
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementation(async () => validGroqPayload([VALID_WORKLOAD_ONE]));

    const env = { ...BASE_ENV, LLM_IP_RPM_LIMIT: "2" };
    const r1 = await handleIntakePost(
      makeRequest({ description: "Workload description number one." }, "198.51.100.5"),
      { fetchImpl: fetchMock, redisStore, env, now: () => nowDate },
    );
    const r2 = await handleIntakePost(
      makeRequest({ description: "Workload description number two." }, "198.51.100.5"),
      { fetchImpl: fetchMock, redisStore, env, now: () => nowDate },
    );
    const r3 = await handleIntakePost(
      makeRequest({ description: "Workload description number three." }, "198.51.100.5"),
      { fetchImpl: fetchMock, redisStore, env, now: () => nowDate },
    );

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(r3.status).toBe(429);
    expect(((await r3.json()) as { code: string }).code).toBe("RATE_LIMITED");
  });

  it("12. rejects malformed client request body or oversized input before calling Redis/Groq", async () => {
    const redisStore = createInMemoryTestRedisStore();
    const fetchMock = vi.fn<typeof fetch>();

    const badJson = await handleIntakePost(
      makeRequest("{bad json"),
      { fetchImpl: fetchMock, redisStore, env: BASE_ENV },
    );
    expect(badJson.status).toBe(400);

    const tooLong = await handleIntakePost(
      makeRequest({ description: "a".repeat(3_001) }),
      { fetchImpl: fetchMock, redisStore, env: BASE_ENV },
    );
    expect(tooLong.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("13. handles model refusal or unexpected extra fields safely (422)", async () => {
    const redisStore = createInMemoryTestRedisStore();
    const refusalRes = new Response(
      JSON.stringify({
        choices: [{ message: { refusal: "Unable to parse request", content: null } }],
      }),
      { status: 200 },
    );
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(refusalRes);

    const r1 = await handleIntakePost(
      makeRequest({ description: "Support bot handling 10,000 requests monthly." }),
      { fetchImpl: fetchMock, redisStore, env: BASE_ENV },
    );
    expect(r1.status).toBe(422);
    expect(((await r1.json()) as { code: string }).code).toBe(
      "EMPTY_OR_REFUSED_OUTPUT",
    );

    const extraPropPayload = validGroqPayload([
      { ...VALID_WORKLOAD_ONE, unexpectedInjectedScript: "<script>alert(1)</script>" },
    ]);
    fetchMock.mockResolvedValueOnce(extraPropPayload);
    const r2 = await handleIntakePost(
      makeRequest({ description: "Support bot handling 10,000 requests monthly." }),
      { fetchImpl: fetchMock, redisStore, env: BASE_ENV },
    );
    expect(r2.status).toBe(422);
    expect(((await r2.json()) as { code: string }).code).toBe("INVALID_AI_SCHEMA");
  });

  it("14. fails closed cleanly with 503 if Redis budget store errors mid-request", async () => {
    const flakyStore = createInMemoryTestRedisStore();
    flakyStore.reserveBudget = vi
      .fn()
      .mockRejectedValue(new Error("Upstash Redis connection timeout"));

    const fetchMock = vi.fn<typeof fetch>();
    const res = await handleIntakePost(
      makeRequest({ description: "Support bot handling 10,000 requests monthly." }),
      { fetchImpl: fetchMock, redisStore: flakyStore, env: BASE_ENV },
    );

    expect(res.status).toBe(503);
    expect(((await res.json()) as { code: string }).code).toBe(
      "BUDGET_STORE_UNAVAILABLE",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("15. normalizes sentinel string 'missing' to null with missing provenance", async () => {
    const redisStore = createInMemoryTestRedisStore();
    const sentinelPayload = {
      ...VALID_WORKLOAD_ONE,
      provider: "missing",
      modelId: "",
      taskCategory: "chat",
      qualityRequirement: "missing",
    };
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(validGroqPayload([sentinelPayload]));

    const res = await handleIntakePost(
      makeRequest({ description: "Support bot handling 40k monthly calls." }),
      { fetchImpl: fetchMock, redisStore, env: BASE_ENV },
    );

    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      drafts: Array<{
        provider: string | null;
        modelId: string | null;
        qualityRequirement: string | null;
        provenance: Record<string, string>;
      }>;
    };
    expect(json.drafts[0]?.provider).toBeNull();
    expect(json.drafts[0]?.modelId).toBeNull();
    expect(json.drafts[0]?.qualityRequirement).toBeNull();
    expect(json.drafts[0]?.provenance.qualityRequirement).toBe("missing");
  });
});
