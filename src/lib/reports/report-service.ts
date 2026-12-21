import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  type AtomicRedisStore,
  createUpstashRedisStore,
  hashClientIp,
} from "@/lib/ai/budget-guard";
import {
  type PublicReportLookupResult,
  type ReportAndLeadRepository,
  createSupabaseRepository,
  isSupabaseConfigured,
} from "@/lib/db/repository";
import { calculateOptimizationReport } from "@/lib/optimization";
import {
  PRICING_CATALOG_VERSION,
  sanitizeReportForPublic,
} from "@/lib/reports/sanitize";
import {
  buildPublicReportUrl,
  generatePublicReportId,
  getCanonicalOrigin,
  isLocalOrigin,
  isValidPublicReportId,
} from "@/lib/utils/url";
import { CreateReportRequestSchema } from "@/lib/validation/lead";

export const MAX_REPORT_BODY_BYTES = 32_768;
export const REPORT_IP_RPM_LIMIT = 10;

export interface ReportRouteDeps {
  repository?: ReportAndLeadRepository | null;
  redisStore?: AtomicRedisStore | null;
  env?: Record<string, string | undefined>;
  now?: () => Date;
}

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function resolveRepository(
  deps: ReportRouteDeps,
  env: Record<string, string | undefined>,
): ReportAndLeadRepository | null {
  if (deps.repository !== undefined) return deps.repository;
  if (!isSupabaseConfigured(env)) return null;
  return createSupabaseRepository(
    env.SUPABASE_URL!.trim(),
    env.SUPABASE_SERVICE_ROLE_KEY!.trim(),
  );
}

function resolveRedis(
  deps: ReportRouteDeps,
  env: Record<string, string | undefined>,
): AtomicRedisStore | null {
  if (deps.redisStore !== undefined) return deps.redisStore;
  const url = env.UPSTASH_REDIS_REST_URL?.trim();
  const token = env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;
  return createUpstashRedisStore(url, token);
}

export async function handleCreateReportPost(
  request: NextRequest,
  deps: ReportRouteDeps = {},
): Promise<NextResponse> {
  const env = deps.env ?? process.env;
  const now = deps.now ?? (() => new Date());

  const rawText = await request.text().catch(() => "");
  if (!rawText || Buffer.byteLength(rawText, "utf8") > MAX_REPORT_BODY_BYTES) {
    return NextResponse.json(
      {
        code: "INVALID_REQUEST",
        error: "Request body is empty or exceeds the 32KB limit.",
      },
      { status: 400 },
    );
  }

  let rawJson: unknown;
  try {
    rawJson = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      { code: "INVALID_REQUEST", error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  const parsed = CreateReportRequestSchema.safeParse(rawJson);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: "INVALID_REQUEST",
        error:
          parsed.error.issues[0]?.message ??
          "Invalid workload payload for report generation.",
      },
      { status: 400 },
    );
  }

  const redisStore = resolveRedis(deps, env);
  if (!redisStore) {
    return NextResponse.json(
      {
        code: "RATE_LIMIT_STORE_UNAVAILABLE",
        error:
          "Shared rate-limiting storage is unconfigured. Public report saving is disabled until Redis is available.",
      },
      { status: 503 },
    );
  }

  const currentNow = now();
  const ipHash = hashClientIp(getClientIp(request));
  const minuteBucket = Math.floor(currentNow.getTime() / 60_000);
  const limit = Number(env.REPORT_IP_RPM_LIMIT ?? REPORT_IP_RPM_LIMIT) || REPORT_IP_RPM_LIMIT;

  try {
    const rl = await redisStore.checkRateLimit({
      key: `tokenwise:rl:reports:${ipHash}:${minuteBucket}`,
      limit,
      windowSeconds: 65,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        {
          code: "RATE_LIMITED",
          error: "Too many report creation requests. Please wait a minute and retry.",
        },
        { status: 429, headers: { "Retry-After": "60" } },
      );
    }
  } catch {
    return NextResponse.json(
      {
        code: "RATE_LIMIT_STORE_UNAVAILABLE",
        error: "Unable to verify rate limits safely. Report creation blocked.",
      },
      { status: 503 },
    );
  }

  const repository = resolveRepository(deps, env);
  if (!repository) {
    return NextResponse.json(
      {
        code: "STORAGE_UNAVAILABLE",
        error:
          "Persistent report storage (Supabase) is not yet configured on this server. Your local results remain available in this browser.",
      },
      { status: 503 },
    );
  }

  // Always recalculate deterministically on the server from validated workloads
  const calculated = calculateOptimizationReport(
    parsed.data.workloads,
    parsed.data.assumptions,
  );
  const publicId = generatePublicReportId();
  const sanitizedReport = sanitizeReportForPublic(calculated, {
    publicId,
    createdAt: currentNow.toISOString(),
    pricingCatalogVersion: PRICING_CATALOG_VERSION,
  });

  const idempotencyHash = parsed.data.idempotencyKey
    ? createHash("sha256")
        .update(`report:${parsed.data.idempotencyKey}`)
        .digest("hex")
    : null;

  try {
    const stored = await repository.insertReport({
      publicId,
      schemaVersion: sanitizedReport.schemaVersion,
      pricingCatalogVersion: sanitizedReport.pricingCatalogVersion,
      pricingVerifiedDate: sanitizedReport.pricingVerifiedDate,
      baselineMonthlyUsd: sanitizedReport.baselineMonthlyUsd,
      optimizedMonthlyUsd: sanitizedReport.optimizedMonthlyUsd,
      monthlySavingsUsd: sanitizedReport.monthlySavingsUsd,
      annualSavingsUsd: sanitizedReport.annualSavingsUsd,
      savingsPercent: sanitizedReport.savingsPercent,
      meterlineMonthlyDiscountUsd:
        sanitizedReport.meterlineScenario.meterlineMonthlyDiscountUsd,
      thresholdTier: sanitizedReport.thresholdTier,
      sanitizedReport,
      idempotencyHash,
    });

    const origin = getCanonicalOrigin(env);
    const shareUrl = buildPublicReportUrl(stored.publicId, env);

    return NextResponse.json(
      {
        publicId: stored.publicId,
        shareUrl,
        isLocalOrigin: isLocalOrigin(origin),
        createdAt: stored.createdAt,
        report: stored.sanitizedReport,
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json(
      {
        code: "STORAGE_ERROR",
        error:
          "Unable to save your report right now. Your local results remain visible below.",
      },
      { status: 500 },
    );
  }
}

export type PublicReportLookupOutcome =
  | PublicReportLookupResult
  | { status: "invalid_id" }
  | { status: "db_unavailable" };

export async function getPublicReportLookup(
  publicId: string,
  deps: ReportRouteDeps = {},
): Promise<PublicReportLookupOutcome> {
  if (!isValidPublicReportId(publicId)) {
    return { status: "invalid_id" };
  }

  const env = deps.env ?? process.env;
  const now = deps.now ?? (() => new Date());
  const repository = resolveRepository(deps, env);
  if (!repository) {
    return { status: "db_unavailable" };
  }

  try {
    return await repository.findPublicReportForView(publicId, now());
  } catch {
    return { status: "db_unavailable" };
  }
}
