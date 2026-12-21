import { NextRequest, NextResponse } from "next/server";
import {
  type AtomicRedisStore,
  createUpstashRedisStore,
  getUtcDateKey,
  hashClientIp,
} from "@/lib/ai/budget-guard";
import {
  type ReportAndLeadRepository,
  createSupabaseRepository,
  isSupabaseConfigured,
} from "@/lib/db/repository";
import {
  type TransactionalEmailSender,
  createResendEmailSender,
  isResendConfigured,
} from "@/lib/email/resend";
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
} from "@/lib/utils/url";
import { CreateLeadRequestSchema } from "@/lib/validation/lead";

export const MAX_LEAD_BODY_BYTES = 32_768;
export const LEAD_IP_RPM_LIMIT = 5;
export const EMAIL_IP_RPH_LIMIT = 5;
export const EMAIL_RECIPIENT_RPH_LIMIT = 3;
export const EMAIL_GLOBAL_RPD_LIMIT = 80;

export interface LeadRouteDeps {
  repository?: ReportAndLeadRepository | null;
  redisStore?: AtomicRedisStore | null;
  emailSender?: TransactionalEmailSender | null;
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
  deps: LeadRouteDeps,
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
  deps: LeadRouteDeps,
  env: Record<string, string | undefined>,
): AtomicRedisStore | null {
  if (deps.redisStore !== undefined) return deps.redisStore;
  const url = env.UPSTASH_REDIS_REST_URL?.trim();
  const token = env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;
  return createUpstashRedisStore(url, token);
}

function resolveEmailSender(
  deps: LeadRouteDeps,
  env: Record<string, string | undefined>,
): TransactionalEmailSender | null {
  if (deps.emailSender !== undefined) return deps.emailSender;
  if (!isResendConfigured(env)) return null;
  return createResendEmailSender(
    env.RESEND_API_KEY!.trim(),
    env.RESEND_FROM_EMAIL!.trim(),
  );
}

export async function handleCreateLeadPost(
  request: NextRequest,
  deps: LeadRouteDeps = {},
): Promise<NextResponse> {
  const env = deps.env ?? process.env;
  const now = deps.now ?? (() => new Date());

  const rawText = await request.text().catch(() => "");
  if (!rawText || Buffer.byteLength(rawText, "utf8") > MAX_LEAD_BODY_BYTES) {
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

  const parsed = CreateLeadRequestSchema.safeParse(rawJson);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: "INVALID_REQUEST",
        error:
          parsed.error.issues[0]?.message ?? "Invalid lead submission details.",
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
          "Shared rate-limiting storage is unavailable. Lead submission is safely disabled until Redis is reachable.",
      },
      { status: 503 },
    );
  }

  const currentNow = now();
  const ipHash = hashClientIp(getClientIp(request));
  const minuteBucket = Math.floor(currentNow.getTime() / 60_000);
  const hourBucket = Math.floor(currentNow.getTime() / 3_600_000);

  const leadRpm =
    Number(env.LEAD_IP_RPM_LIMIT ?? LEAD_IP_RPM_LIMIT) || LEAD_IP_RPM_LIMIT;

  try {
    const rl = await redisStore.checkRateLimit({
      key: `tokenwise:rl:leads:${ipHash}:${minuteBucket}`,
      limit: leadRpm,
      windowSeconds: 65,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        {
          code: "RATE_LIMITED",
          error:
            "Too many submissions from your connection. Please wait a minute before retrying.",
        },
        { status: 429, headers: { "Retry-After": "60" } },
      );
    }
  } catch {
    return NextResponse.json(
      {
        code: "RATE_LIMIT_STORE_UNAVAILABLE",
        error: "Unable to enforce submission rate limit safely.",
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
          "Lead and report storage (Supabase) is not yet configured. Your local optimization results remain intact.",
      },
      { status: 503 },
    );
  }

  let reportInternalId: string;
  let publicId: string;
  let sanitizedReport: ReturnType<typeof sanitizeReportForPublic>;
  let createdReportInline = false;

  if (parsed.data.reportPublicId) {
    let found: Awaited<
      ReturnType<ReportAndLeadRepository["findReportInternalByPublicId"]>
    >;
    try {
      found = await repository.findReportInternalByPublicId(
        parsed.data.reportPublicId,
      );
    } catch {
      return NextResponse.json(
        {
          code: "STORAGE_ERROR",
          error: "Unable to verify associated report right now.",
        },
        { status: 500 },
      );
    }
    if (!found) {
      return NextResponse.json(
        {
          code: "REPORT_NOT_FOUND",
          error: "Associated optimization report was not found.",
        },
        { status: 404 },
      );
    }
    reportInternalId = found.id;
    publicId = parsed.data.reportPublicId;
    sanitizedReport = found.sanitizedReport;
  } else {
    // Recalculate deterministically server-side and create snapshot cleanly
    const calculated = calculateOptimizationReport(
      parsed.data.workloads!,
      parsed.data.assumptions!,
    );
    publicId = generatePublicReportId();
    sanitizedReport = sanitizeReportForPublic(calculated, {
      publicId,
      createdAt: currentNow.toISOString(),
      pricingCatalogVersion: PRICING_CATALOG_VERSION,
    });

    try {
      const insertedReport = await repository.insertReport({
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
        idempotencyHash: null,
      });
      reportInternalId = insertedReport.id;
      publicId = insertedReport.publicId;
      createdReportInline = true;
    } catch {
      return NextResponse.json(
        {
          code: "STORAGE_ERROR",
          error: "Unable to persist optimization report.",
        },
        { status: 500 },
      );
    }
  }

  let leadResult: Awaited<
    ReturnType<ReportAndLeadRepository["upsertLeadForReport"]>
  >;
  try {
    leadResult = await repository.upsertLeadForReport({
      reportId: reportInternalId,
      name: parsed.data.name || null,
      email: parsed.data.email,
      companyName: parsed.data.companyName || null,
      role: parsed.data.role || null,
      monthlySpendBand: parsed.data.monthlySpendBand ?? null,
      currentMonthlyUsd: sanitizedReport.baselineMonthlyUsd,
      estimatedMonthlySavingsUsd: sanitizedReport.monthlySavingsUsd,
      leadCategory: sanitizedReport.thresholdTier,
      requestedAction: parsed.data.requestedAction,
      consentAccepted: parsed.data.consentAccepted,
      idempotencyKey: parsed.data.idempotencyKey ?? null,
    });
  } catch {
    if (createdReportInline) {
      await repository.deleteReportIfOrphaned(reportInternalId).catch(() => {});
    }
    return NextResponse.json(
      {
        code: "STORAGE_ERROR",
        error: "Unable to save lead information safely.",
      },
      { status: 500 },
    );
  }

  const origin = getCanonicalOrigin(env);
  const shareUrl = buildPublicReportUrl(publicId, env);

  if (leadResult.alreadyAccepted) {
    return NextResponse.json(
      {
        leadSaved: true,
        duplicateSuppressed: true,
        emailStatus: "accepted",
        providerMessageId: leadResult.lead.emailProviderId,
        reportPublicId: publicId,
        shareUrl,
        isLocalOrigin: isLocalOrigin(origin),
        message:
          "Your request was already recorded and accepted for email delivery. Opening your report link below.",
      },
      { status: 200 },
    );
  }

  const emailSender = resolveEmailSender(deps, env);
  if (!emailSender) {
    await repository
      .updateLeadEmailStatus(leadResult.lead.id, {
        emailStatus: "failed",
        emailError: "Transactional email provider (Resend) is not configured.",
      })
      .catch(() => {});

    return NextResponse.json(
      {
        leadSaved: true,
        duplicateSuppressed: false,
        emailStatus: "failed",
        providerMessageId: null,
        reportPublicId: publicId,
        shareUrl,
        isLocalOrigin: isLocalOrigin(origin),
        message:
          "Your report and request were saved, but email delivery is not configured on this server yet. Use your report link directly or retry later.",
      },
      { status: 201 },
    );
  }

  const emailLockKey = `tokenwise:lock:email:${leadResult.lead.id}`;
  let lockAcquired = false;
  try {
    const lock = await redisStore.acquireConcurrency({
      key: emailLockKey,
      maxConcurrent: 1,
      ttlSeconds: 30,
    });
    lockAcquired = lock.acquired;
  } catch {
    return NextResponse.json(
      {
        leadSaved: true,
        duplicateSuppressed: false,
        emailStatus: leadResult.lead.emailStatus,
        providerMessageId: leadResult.lead.emailProviderId,
        reportPublicId: publicId,
        shareUrl,
        isLocalOrigin: isLocalOrigin(origin),
        message:
          "Your report is saved, but concurrent email lock verification failed safely. Access your report directly below or retry shortly.",
      },
      { status: 503 },
    );
  }

  if (!lockAcquired) {
    return NextResponse.json(
      {
        leadSaved: true,
        duplicateSuppressed: true,
        emailStatus: leadResult.lead.emailStatus,
        providerMessageId: leadResult.lead.emailProviderId,
        reportPublicId: publicId,
        shareUrl,
        isLocalOrigin: isLocalOrigin(origin),
        message:
          "Your report request is already being processed. Opening your shareable report link below.",
      },
      { status: 200 },
    );
  }

  try {
    const emailRph =
      Number(env.EMAIL_IP_RPH_LIMIT ?? EMAIL_IP_RPH_LIMIT) ||
      EMAIL_IP_RPH_LIMIT;
    const recipientRph =
      Number(env.EMAIL_RECIPIENT_RPH_LIMIT ?? EMAIL_RECIPIENT_RPH_LIMIT) ||
      EMAIL_RECIPIENT_RPH_LIMIT;
    const globalRpd =
      Number(env.EMAIL_GLOBAL_RPD_LIMIT ?? EMAIL_GLOBAL_RPD_LIMIT) ||
      EMAIL_GLOBAL_RPD_LIMIT;
    const recipientHash = hashClientIp(parsed.data.email);
    const utcDate = getUtcDateKey(currentNow);

    try {
      const emailRl = await redisStore.checkRateLimit({
        key: `tokenwise:rl:email:${ipHash}:${hourBucket}`,
        limit: emailRph,
        windowSeconds: 3660,
      });
      if (!emailRl.allowed) {
        await repository
          .updateLeadEmailStatus(leadResult.lead.id, {
            emailStatus: "failed",
            emailError: "Hourly email delivery cap reached for this IP address.",
          })
          .catch(() => {});

        return NextResponse.json(
          {
            leadSaved: true,
            duplicateSuppressed: false,
            emailStatus: "failed",
            providerMessageId: null,
            reportPublicId: publicId,
            shareUrl,
            isLocalOrigin: isLocalOrigin(origin),
            message:
              "Your report is saved, but hourly email limit for your connection was reached. Access your report directly below or retry later.",
          },
          { status: 429 },
        );
      }

      const recipientRl = await redisStore.checkRateLimit({
        key: `tokenwise:rl:email:recipient:${recipientHash}:${hourBucket}`,
        limit: recipientRph,
        windowSeconds: 3660,
      });
      if (!recipientRl.allowed) {
        await repository
          .updateLeadEmailStatus(leadResult.lead.id, {
            emailStatus: "failed",
            emailError:
              "Hourly email delivery cap reached for this recipient address.",
          })
          .catch(() => {});

        return NextResponse.json(
          {
            leadSaved: true,
            duplicateSuppressed: false,
            emailStatus: "failed",
            providerMessageId: null,
            reportPublicId: publicId,
            shareUrl,
            isLocalOrigin: isLocalOrigin(origin),
            message:
              "Your report is saved, but too many emails were requested for this recipient address this hour. Open your report link directly below.",
          },
          { status: 429 },
        );
      }

      const globalRl = await redisStore.checkRateLimit({
        key: `tokenwise:rl:email:global:${utcDate}`,
        limit: globalRpd,
        windowSeconds: 25 * 60 * 60,
      });
      if (!globalRl.allowed) {
        await repository
          .updateLeadEmailStatus(leadResult.lead.id, {
            emailStatus: "failed",
            emailError: "Global daily transactional email quota reached.",
          })
          .catch(() => {});

        return NextResponse.json(
          {
            leadSaved: true,
            duplicateSuppressed: false,
            emailStatus: "failed",
            providerMessageId: null,
            reportPublicId: publicId,
            shareUrl,
            isLocalOrigin: isLocalOrigin(origin),
            message:
              "Your report is saved, but daily system email capacity was reached. Open your report link directly below.",
          },
          { status: 429 },
        );
      }
    } catch {
      await repository
        .updateLeadEmailStatus(leadResult.lead.id, {
          emailStatus: "failed",
          emailError: "Unable to verify email rate limit safely.",
        })
        .catch(() => {});
      return NextResponse.json(
        {
          leadSaved: true,
          duplicateSuppressed: false,
          emailStatus: "failed",
          providerMessageId: null,
          reportPublicId: publicId,
          shareUrl,
          isLocalOrigin: isLocalOrigin(origin),
          message:
            "Your report is saved, but email delivery could not be verified safely.",
        },
        { status: 503 },
      );
    }

    const sendResult = await emailSender.sendReportEmail({
      to: parsed.data.email,
      recipientName: parsed.data.name || null,
      report: sanitizedReport,
      reportUrl: shareUrl,
      requestedAction: parsed.data.requestedAction,
      idempotencyKey: `lead:${leadResult.lead.id}:${minuteBucket}`,
    });

    await repository
      .updateLeadEmailStatus(leadResult.lead.id, {
        emailStatus: sendResult.status,
        emailProviderId: sendResult.providerMessageId,
        emailError: sendResult.errorMessage,
      })
      .catch(() => {});

    return NextResponse.json(
      {
        leadSaved: true,
        duplicateSuppressed: false,
        emailStatus: sendResult.status,
        providerMessageId: sendResult.providerMessageId,
        reportPublicId: publicId,
        shareUrl,
        isLocalOrigin: isLocalOrigin(origin),
        message:
          sendResult.status === "accepted"
            ? "Report saved and email accepted by Resend for delivery (inbox arrival depends on recipient mail servers and verified sender domains)."
            : `Report saved, but email delivery failed (${sendResult.errorMessage ?? "provider rejection"}). You can open the report link directly or retry email delivery.`,
      },
      { status: 201 },
    );
  } finally {
    await redisStore.releaseConcurrency({ key: emailLockKey }).catch(() => {});
  }
}
