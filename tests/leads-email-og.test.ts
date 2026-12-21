import { NextRequest } from "next/server";
import { ImageResponse } from "next/og";
import { describe, expect, it, vi } from "vitest";
import { createInMemoryTestRedisStore } from "@/lib/ai/budget-guard";
import { createInMemoryTestRepository } from "@/lib/db/repository";
import type { TransactionalEmailSender } from "@/lib/email/resend";
import { buildReportEmailContent } from "@/lib/email/templates";
import { handleCreateLeadPost } from "@/lib/leads/lead-service";
import {
  calculateOptimizationReport,
  determineThresholdTier,
} from "@/lib/optimization";
import { buildReportMetadata } from "@/lib/reports/metadata";
import { renderReportOgElement } from "@/lib/reports/og-card";
import { sanitizeReportForPublic } from "@/lib/reports/sanitize";
import { DEFAULT_OPTIMIZATION_ASSUMPTIONS } from "@/lib/validation/workload";

const SAMPLE_WORKLOAD = {
  id: "wl-lead-1",
  name: "Support Assistant",
  provider: "openai" as const,
  modelId: "gpt-6.2-sol",
  monthlyRequests: 100_000,
  avgInputTokens: 2_000,
  avgOutputTokens: 500,
  taskCategory: "chat" as const,
  qualityRequirement: "good_enough" as const,
  repeatedPrefixPercent: 40,
  batchEligiblePercent: 0,
};

function makeLeadRequest(body: unknown, ip = "198.51.100.88"): NextRequest {
  return new NextRequest("http://localhost:3000/api/leads", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(body),
  });
}

describe("Lead Capture, Thresholds, Transactional Email & Metadata", () => {
  it("enforces exact assignment CTA threshold boundaries ($0, $49.99, $50, $1000, $1000.01)", () => {
    expect(determineThresholdTier(0)).toBe("already_efficient");
    expect(determineThresholdTier(49.99)).toBe("low_savings");
    expect(determineThresholdTier(50)).toBe("standard_savings");
    expect(determineThresholdTier(1_000)).toBe("standard_savings");
    expect(determineThresholdTier(1_000.01)).toBe("high_savings");
  });

  it("persists report & lead cleanly, dispatches email, and suppresses duplicate spam", async () => {
    const repository = createInMemoryTestRepository();
    const redisStore = createInMemoryTestRedisStore();
    const sendSpy = vi.fn<TransactionalEmailSender["sendReportEmail"]>().mockResolvedValue({
      status: "accepted",
      providerMessageId: "re_msg_12345",
      errorMessage: null,
    });

    const firstRes = await handleCreateLeadPost(
      makeLeadRequest({
        workloads: [SAMPLE_WORKLOAD],
        assumptions: DEFAULT_OPTIMIZATION_ASSUMPTIONS,
        email: "  Founder@Example.COM ",
        companyName: "Example Labs",
        role: "CTO",
        monthlySpendBand: "2500_to_10000",
        requestedAction: "email_report",
        consentAccepted: true,
      }),
      {
        repository,
        redisStore,
        emailSender: { sendReportEmail: sendSpy },
        env: { APP_URL: "https://tokenwise.app" },
      },
    );

    expect(firstRes.status).toBe(201);
    const firstJson = (await firstRes.json()) as {
      leadSaved: boolean;
      emailStatus: string;
      providerMessageId: string;
      reportPublicId: string;
      shareUrl: string;
    };
    expect(firstJson.leadSaved).toBe(true);
    expect(firstJson.emailStatus).toBe("accepted");
    expect(firstJson.providerMessageId).toBe("re_msg_12345");
    expect(firstJson.shareUrl).toBe(
      `https://tokenwise.app/report/${firstJson.reportPublicId}`,
    );
    expect(sendSpy).toHaveBeenCalledTimes(1);

    // Retry for the same accepted report + email suppresses duplicate resend
    const secondRes = await handleCreateLeadPost(
      makeLeadRequest({
        reportPublicId: firstJson.reportPublicId,
        email: "founder@example.com",
        requestedAction: "email_report",
        consentAccepted: true,
      }),
      {
        repository,
        redisStore,
        emailSender: { sendReportEmail: sendSpy },
        env: { APP_URL: "https://tokenwise.app" },
      },
    );

    expect(secondRes.status).toBe(200);
    const secondJson = (await secondRes.json()) as {
      duplicateSuppressed: boolean;
      emailStatus: string;
    };
    expect(secondJson.duplicateSuppressed).toBe(true);
    expect(secondJson.emailStatus).toBe("accepted");
    expect(sendSpy).toHaveBeenCalledTimes(1);
    expect(repository.leadsById.size).toBe(1);
  });

  it("preserves lead & report on email provider failure and supports clean retry without duplicates", async () => {
    const repository = createInMemoryTestRepository();
    const redisStore = createInMemoryTestRedisStore();
    const sendMock = vi
      .fn<TransactionalEmailSender["sendReportEmail"]>()
      .mockResolvedValueOnce({
        status: "failed",
        providerMessageId: null,
        errorMessage: "Resend domain unverified",
      })
      .mockResolvedValueOnce({
        status: "accepted",
        providerMessageId: "re_retry_999",
        errorMessage: null,
      });

    const failRes = await handleCreateLeadPost(
      makeLeadRequest({
        workloads: [SAMPLE_WORKLOAD],
        assumptions: DEFAULT_OPTIMIZATION_ASSUMPTIONS,
        email: "retry@example.com",
        requestedAction: "email_report",
        consentAccepted: true,
      }),
      {
        repository,
        redisStore,
        emailSender: { sendReportEmail: sendMock },
      },
    );

    expect(failRes.status).toBe(201);
    const failJson = (await failRes.json()) as {
      leadSaved: boolean;
      emailStatus: string;
      reportPublicId: string;
    };
    expect(failJson.leadSaved).toBe(true);
    expect(failJson.emailStatus).toBe("failed");

    const retryRes = await handleCreateLeadPost(
      makeLeadRequest({
        reportPublicId: failJson.reportPublicId,
        email: "retry@example.com",
        requestedAction: "email_report",
        consentAccepted: true,
      }),
      {
        repository,
        redisStore,
        emailSender: { sendReportEmail: sendMock },
      },
    );

    expect(retryRes.status).toBe(201);
    const retryJson = (await retryRes.json()) as {
      emailStatus: string;
      providerMessageId: string;
    };
    expect(retryJson.emailStatus).toBe("accepted");
    expect(retryJson.providerMessageId).toBe("re_retry_999");
    expect(repository.leadsById.size).toBe(1);
  });

  it("handles missing Resend credentials honestly and prevents orphan reports on lead insert failure", async () => {
    const repository = createInMemoryTestRepository();
    const redisStore = createInMemoryTestRedisStore();

    const noResendRes = await handleCreateLeadPost(
      makeLeadRequest({
        workloads: [SAMPLE_WORKLOAD],
        assumptions: DEFAULT_OPTIMIZATION_ASSUMPTIONS,
        email: "noresend@example.com",
        requestedAction: "email_report",
        consentAccepted: true,
      }),
      { repository, redisStore, emailSender: null, env: {} },
    );
    expect(noResendRes.status).toBe(201);
    expect(((await noResendRes.json()) as { emailStatus: string }).emailStatus).toBe(
      "failed",
    );

    const faultyRepo = createInMemoryTestRepository();
    faultyRepo.upsertLeadForReport = vi
      .fn()
      .mockRejectedValue(new Error("Simulated DB constraint error"));

    const orphanRes = await handleCreateLeadPost(
      makeLeadRequest({
        workloads: [SAMPLE_WORKLOAD],
        assumptions: DEFAULT_OPTIMIZATION_ASSUMPTIONS,
        email: "rollback@example.com",
        requestedAction: "email_report",
        consentAccepted: true,
      }),
      { repository: faultyRepo, redisStore },
    );
    expect(orphanRes.status).toBe(500);
    expect(faultyRepo.reportsByPublicId.size).toBe(0);
  });

  it("validates lead payloads, escapes HTML in email body, and enforces per-IP rate limits", async () => {
    const repository = createInMemoryTestRepository();
    const redisStore = createInMemoryTestRedisStore();

    const badEmail = await handleCreateLeadPost(
      makeLeadRequest({
        workloads: [SAMPLE_WORKLOAD],
        assumptions: DEFAULT_OPTIMIZATION_ASSUMPTIONS,
        email: "not-an-email",
        consentAccepted: true,
      }),
      { repository, redisStore },
    );
    expect(badEmail.status).toBe(400);

    const noConsent = await handleCreateLeadPost(
      makeLeadRequest({
        workloads: [SAMPLE_WORKLOAD],
        assumptions: DEFAULT_OPTIMIZATION_ASSUMPTIONS,
        email: "ok@example.com",
        consentAccepted: false,
      }),
      { repository, redisStore },
    );
    expect(noConsent.status).toBe(400);

    // Rate limit test (limit = 2)
    const sendOk: TransactionalEmailSender = {
      sendReportEmail: async () => ({
        status: "accepted",
        providerMessageId: "re_1",
        errorMessage: null,
      }),
    };
    const env = { LEAD_IP_RPM_LIMIT: "2" };
    const r1 = await handleCreateLeadPost(
      makeLeadRequest(
        {
          workloads: [SAMPLE_WORKLOAD],
          assumptions: DEFAULT_OPTIMIZATION_ASSUMPTIONS,
          email: "a@example.com",
          consentAccepted: true,
        },
        "203.0.113.55",
      ),
      { repository, redisStore, emailSender: sendOk, env },
    );
    const r2 = await handleCreateLeadPost(
      makeLeadRequest(
        {
          workloads: [SAMPLE_WORKLOAD],
          assumptions: DEFAULT_OPTIMIZATION_ASSUMPTIONS,
          email: "b@example.com",
          consentAccepted: true,
        },
        "203.0.113.55",
      ),
      { repository, redisStore, emailSender: sendOk, env },
    );
    const r3 = await handleCreateLeadPost(
      makeLeadRequest(
        {
          workloads: [SAMPLE_WORKLOAD],
          assumptions: DEFAULT_OPTIMIZATION_ASSUMPTIONS,
          email: "c@example.com",
          consentAccepted: true,
        },
        "203.0.113.55",
      ),
      { repository, redisStore, emailSender: sendOk, env },
    );
    expect(r1.status).toBe(201);
    expect(r2.status).toBe(201);
    expect(r3.status).toBe(429);

    // Escaping & content verification
    const calc = calculateOptimizationReport([SAMPLE_WORKLOAD]);
    const sanitized = sanitizeReportForPublic(calc, {
      publicId: "emailEscapeTest12",
    });
    const emailContent = buildReportEmailContent({
      report: sanitized,
      reportUrl: "https://tokenwise.app/report/emailEscapeTest12",
      requestedAction: "email_report",
      recipientName: `<script>alert("xss")</script>`,
    });
    expect(emailContent.html).not.toContain("<script>");
    expect(emailContent.html).toContain("&lt;script&gt;");
    expect(emailContent.html).toContain("https://tokenwise.app/report/emailEscapeTest12");
    expect(emailContent.text).toContain("Current monthly spend:");
  });

  it("generates distinct dynamic Open Graph cards and social metadata per report", () => {
    const smallCalc = calculateOptimizationReport([
      { ...SAMPLE_WORKLOAD, monthlyRequests: 5_000 },
    ]);
    const bigCalc = calculateOptimizationReport([
      { ...SAMPLE_WORKLOAD, monthlyRequests: 500_000 },
    ]);

    const smallSan = sanitizeReportForPublic(smallCalc, {
      publicId: "smallReportId123",
    });
    const bigSan = sanitizeReportForPublic(bigCalc, {
      publicId: "largeReportId123",
    });

    const smallMeta = buildReportMetadata(
      smallSan.publicId,
      { status: "found", report: smallSan, expiresAt: null },
      { APP_URL: "https://tokenwise.dev" },
    );
    const bigMeta = buildReportMetadata(
      bigSan.publicId,
      { status: "found", report: bigSan, expiresAt: null },
      { APP_URL: "https://tokenwise.dev" },
    );

    expect(smallMeta.title).not.toBe(bigMeta.title);
    expect(smallMeta.twitter).toMatchObject({ card: "summary_large_image" });
    expect(JSON.stringify(smallMeta.openGraph)).toContain(
      "https://tokenwise.dev/report/smallReportId123/opengraph-image",
    );
    expect(JSON.stringify(bigMeta.openGraph)).toContain(
      "https://tokenwise.dev/report/largeReportId123/opengraph-image",
    );

    const ogSmall = JSON.stringify(renderReportOgElement(smallSan));
    const ogBig = JSON.stringify(renderReportOgElement(bigSan));
    expect(ogSmall).not.toBe(ogBig);
    expect(ogSmall).toContain("TokenWise");
    expect(ogBig).toContain("TokenWise");
  });

  it("renders valid 1200x630 PNG buffers via next/og ImageResponse for sanitized reports", async () => {
    const calc = calculateOptimizationReport([SAMPLE_WORKLOAD]);
    const sanitized = sanitizeReportForPublic(calc, {
      publicId: "pngRenderCheck12",
      createdAt: "2026-12-21T10:00:00Z",
    });

    const res = new ImageResponse(renderReportOgElement(sanitized), {
      width: 1200,
      height: 630,
    });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("image/png");

    const buf = Buffer.from(await res.arrayBuffer());
    expect(buf[0]).toBe(0x89);
    expect(buf[1]).toBe(0x50);
    expect(buf.readUInt32BE(16)).toBe(1200);
    expect(buf.readUInt32BE(20)).toBe(630);
  });

  it("prevents concurrent bursts from bypassing email idempotency via per-lead lock", async () => {
    const repository = createInMemoryTestRepository();
    const redisStore = createInMemoryTestRedisStore();
    const rawReport = calculateOptimizationReport([SAMPLE_WORKLOAD]);
    const sanitized = sanitizeReportForPublic(rawReport, {
      publicId: "concurrentReport12",
    });
    await repository.insertReport({
      publicId: "concurrentReport12",
      schemaVersion: 1,
      pricingCatalogVersion: sanitized.pricingCatalogVersion,
      pricingVerifiedDate: sanitized.pricingVerifiedDate,
      baselineMonthlyUsd: sanitized.baselineMonthlyUsd,
      optimizedMonthlyUsd: sanitized.optimizedMonthlyUsd,
      monthlySavingsUsd: sanitized.monthlySavingsUsd,
      annualSavingsUsd: sanitized.annualSavingsUsd,
      savingsPercent: sanitized.savingsPercent,
      meterlineMonthlyDiscountUsd: 0,
      thresholdTier: sanitized.thresholdTier,
      sanitizedReport: sanitized,
    });

    const slowSendSpy = vi
      .fn<TransactionalEmailSender["sendReportEmail"]>()
      .mockImplementation(async () => {
        await new Promise((resolve) => setTimeout(resolve, 25));
        return {
          status: "accepted",
          providerMessageId: "re_concurrent_ok",
          errorMessage: null,
        };
      });

    const burst = await Promise.all(
      Array.from({ length: 4 }, (_, idx) =>
        handleCreateLeadPost(
          makeLeadRequest(
            {
              reportPublicId: "concurrentReport12",
              email: "race@example.com",
              requestedAction: "email_report",
              consentAccepted: true,
            },
            `198.51.100.${10 + idx}`,
          ),
          {
            repository,
            redisStore,
            emailSender: { sendReportEmail: slowSendSpy },
          },
        ),
      ),
    );

    expect(slowSendSpy).toHaveBeenCalledTimes(1);
    expect(repository.leadsById.size).toBe(1);
    for (const r of burst) {
      expect([200, 201]).toContain(r.status);
    }
  });

  it("enforces recipient-level hourly cap and global daily cap across rotating IPs", async () => {
    const repository = createInMemoryTestRepository();
    const redisStore = createInMemoryTestRedisStore();
    const sendSpy = vi
      .fn<TransactionalEmailSender["sendReportEmail"]>()
      .mockResolvedValue({
        status: "accepted",
        providerMessageId: "re_ok",
        errorMessage: null,
      });

    // Recipient limit = 2 across 3 rotating IPs
    for (let i = 0; i < 3; i++) {
      const res = await handleCreateLeadPost(
        makeLeadRequest(
          {
            workloads: [SAMPLE_WORKLOAD],
            assumptions: DEFAULT_OPTIMIZATION_ASSUMPTIONS,
            email: "target-victim@example.com",
            requestedAction: "email_report",
            consentAccepted: true,
          },
          `203.0.113.${50 + i}`,
        ),
        {
          repository,
          redisStore,
          emailSender: { sendReportEmail: sendSpy },
          env: {
            EMAIL_RECIPIENT_RPH_LIMIT: "2",
            EMAIL_GLOBAL_RPD_LIMIT: "50",
          },
        },
      );
      if (i < 2) {
        expect(res.status).toBe(201);
      } else {
        expect(res.status).toBe(429);
        const body = (await res.json()) as { leadSaved: boolean; emailStatus: string };
        expect(body.leadSaved).toBe(true);
        expect(body.emailStatus).toBe("failed");
      }
    }
    expect(sendSpy).toHaveBeenCalledTimes(2);

    // Global daily limit = 3 across unique IPs and unique recipients
    const globalRes = await handleCreateLeadPost(
      makeLeadRequest(
        {
          workloads: [SAMPLE_WORKLOAD],
          assumptions: DEFAULT_OPTIMIZATION_ASSUMPTIONS,
          email: "another-user@example.com",
          requestedAction: "email_report",
          consentAccepted: true,
        },
        "192.0.2.99",
      ),
      {
        repository,
        redisStore,
        emailSender: { sendReportEmail: sendSpy },
        env: {
          EMAIL_RECIPIENT_RPH_LIMIT: "10",
          EMAIL_GLOBAL_RPD_LIMIT: "2",
        },
      },
    );
    expect(globalRes.status).toBe(429);
    expect(sendSpy).toHaveBeenCalledTimes(2);
  });
});
