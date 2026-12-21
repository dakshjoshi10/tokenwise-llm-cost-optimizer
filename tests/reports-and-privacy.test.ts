import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { createInMemoryTestRedisStore } from "@/lib/ai/budget-guard";
import { createInMemoryTestRepository } from "@/lib/db/repository";
import { calculateOptimizationReport } from "@/lib/optimization";
import { buildReportMetadata } from "@/lib/reports/metadata";
import { renderReportOgElement } from "@/lib/reports/og-card";
import {
  getPublicReportLookup,
  handleCreateReportPost,
} from "@/lib/reports/report-service";
import { sanitizeReportForPublic } from "@/lib/reports/sanitize";
import { DEFAULT_OPTIMIZATION_ASSUMPTIONS } from "@/lib/validation/workload";

const CONFIDENTIAL_WORKLOAD = {
  id: "wl-secret-1",
  name: "Acme Corp Secret Support for ceo@acme-corp.io (sk-live-secret123)",
  provider: "openai" as const,
  modelId: "gpt-6.2-sol",
  monthlyRequests: 40_000,
  avgInputTokens: 2_000,
  avgOutputTokens: 500,
  taskCategory: "chat" as const,
  qualityRequirement: "good_enough" as const,
  repeatedPrefixPercent: 50,
  batchEligiblePercent: 0,
};

function makeReportRequest(body: unknown, ip = "198.51.100.11"): NextRequest {
  return new NextRequest("http://localhost:3000/api/reports", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("Reports API, Immutability, & Public Sanitization", () => {
  it("recalculates deterministically server-side, generates cryptographic public ID, and avoids client trust", async () => {
    const repository = createInMemoryTestRepository();
    const redisStore = createInMemoryTestRedisStore();

    const res = await handleCreateReportPost(
      makeReportRequest({
        workloads: [CONFIDENTIAL_WORKLOAD],
        assumptions: DEFAULT_OPTIMIZATION_ASSUMPTIONS,
      }),
      {
        repository,
        redisStore,
        env: { APP_URL: "https://tokenwise.example.com" },
      },
    );

    expect(res.status).toBe(201);
    const json = (await res.json()) as {
      publicId: string;
      shareUrl: string;
      isLocalOrigin: boolean;
      report: { baselineMonthlyUsd: number; workloads: Array<{ label: string }> };
    };

    expect(json.publicId).toMatch(/^[A-Za-z0-9_-]{12,32}$/);
    expect(json.shareUrl).toBe(`https://tokenwise.example.com/report/${json.publicId}`);
    expect(json.isLocalOrigin).toBe(false);
    expect(json.report.baselineMonthlyUsd).toBeCloseTo(360, 6);
    expect(json.report.workloads[0]?.label).toBe("Workload 1 — Chat");
  });

  it("rejects manipulated client financial totals and invalid workloads cleanly (400)", async () => {
    const repository = createInMemoryTestRepository();
    const redisStore = createInMemoryTestRedisStore();

    const tampered = await handleCreateReportPost(
      makeReportRequest({
        workloads: [CONFIDENTIAL_WORKLOAD],
        assumptions: DEFAULT_OPTIMIZATION_ASSUMPTIONS,
        monthlySavingsUsd: 999999,
      }),
      { repository, redisStore },
    );
    expect(tampered.status).toBe(400);

    const invalidModel = await handleCreateReportPost(
      makeReportRequest({
        workloads: [{ ...CONFIDENTIAL_WORKLOAD, modelId: "mistral-5-flash" }],
        assumptions: DEFAULT_OPTIMIZATION_ASSUMPTIONS,
      }),
      { repository, redisStore },
    );
    expect(invalidModel.status).toBe(400);
  });

  it("supports idempotent report creation with idempotencyKey", async () => {
    const repository = createInMemoryTestRepository();
    const redisStore = createInMemoryTestRedisStore();

    const body = {
      workloads: [CONFIDENTIAL_WORKLOAD],
      assumptions: DEFAULT_OPTIMIZATION_ASSUMPTIONS,
      idempotencyKey: "client-report-key-001",
    };

    const r1 = await handleCreateReportPost(makeReportRequest(body), {
      repository,
      redisStore,
    });
    const r2 = await handleCreateReportPost(makeReportRequest(body), {
      repository,
      redisStore,
    });

    const j1 = (await r1.json()) as { publicId: string };
    const j2 = (await r2.json()) as { publicId: string };
    expect(j1.publicId).toBe(j2.publicId);
    expect(repository.reportsByPublicId.size).toBe(1);
  });

  it("never leaks emails, company names, secret workload labels, or internal IDs in public snapshots, metadata, or OG trees", async () => {
    const repository = createInMemoryTestRepository();
    const redisStore = createInMemoryTestRedisStore();

    const res = await handleCreateReportPost(
      makeReportRequest({
        workloads: [CONFIDENTIAL_WORKLOAD],
        assumptions: DEFAULT_OPTIMIZATION_ASSUMPTIONS,
      }),
      { repository, redisStore, env: { APP_URL: "https://app.tokenwise.dev" } },
    );
    const created = (await res.json()) as { publicId: string; report: unknown };
    const storedInternal = await repository.findReportInternalByPublicId(
      created.publicId,
    );
    expect(storedInternal).toBeTruthy();

    // Link a private lead record containing sensitive PII
    await repository.upsertLeadForReport({
      reportId: storedInternal!.id,
      name: "Alice Founder",
      email: "alice@acme-corp.io",
      companyName: "Acme Secret Corp",
      role: "CEO",
      monthlySpendBand: "over_10000",
      currentMonthlyUsd: 360,
      estimatedMonthlySavingsUsd: 344,
      leadCategory: "standard_savings",
      requestedAction: "email_report",
      consentAccepted: true,
    });

    const publicLookup = await getPublicReportLookup(created.publicId, {
      repository,
    });
    expect(publicLookup.status).toBe("found");
    if (publicLookup.status !== "found") throw new Error("Expected found");

    const serializedPublic = JSON.stringify(publicLookup.report);
    expect(serializedPublic).not.toContain("alice@acme-corp.io");
    expect(serializedPublic).not.toContain("Alice Founder");
    expect(serializedPublic).not.toContain("Acme Secret Corp");
    expect(serializedPublic).not.toContain("sk-live-secret123");
    expect(serializedPublic).not.toContain(storedInternal!.id);

    const meta = buildReportMetadata(created.publicId, publicLookup, {
      APP_URL: "https://app.tokenwise.dev",
    });
    const serializedMeta = JSON.stringify(meta);
    expect(serializedMeta).not.toContain("Acme");
    expect(serializedMeta).not.toContain("alice");

    const ogJson = JSON.stringify(renderReportOgElement(publicLookup.report));
    expect(ogJson).not.toContain("Acme");
    expect(ogJson).not.toContain("alice");
    expect(ogJson).not.toContain("sk-live-secret123");
  });

  it("handles malformed, unknown, expired, private, and unavailable DB states safely", async () => {
    const repository = createInMemoryTestRepository();

    expect(
      (await getPublicReportLookup("bad id!!", { repository })).status,
    ).toBe("invalid_id");
    expect(
      (await getPublicReportLookup("missingReport1234", { repository })).status,
    ).toBe("not_found");
    expect(
      (await getPublicReportLookup("missingReport1234", { repository: null, env: {} })).status,
    ).toBe("db_unavailable");

    const rawReport = calculateOptimizationReport([CONFIDENTIAL_WORKLOAD]);
    const sanitized = sanitizeReportForPublic(rawReport, {
      publicId: "expiredReport1234",
    });
    const stored = await repository.insertReport({
      publicId: "expiredReport1234",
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

    // Simulate expiry & visibility changes cleanly on in-memory record
    const record = repository.reportsByPublicId.get(stored.publicId)!;
    record.expiresAt = "2020-01-01T00:00:00Z";
    expect(
      (await getPublicReportLookup(stored.publicId, { repository })).status,
    ).toBe("expired");

    record.expiresAt = null;
    record.visibility = "revoked";
    expect(
      (await getPublicReportLookup(stored.publicId, { repository })).status,
    ).toBe("unavailable_visibility");
  });

  it("fails closed with 503 when Redis or Supabase credentials are unconfigured", async () => {
    const noRedis = await handleCreateReportPost(
      makeReportRequest({
        workloads: [CONFIDENTIAL_WORKLOAD],
        assumptions: DEFAULT_OPTIMIZATION_ASSUMPTIONS,
      }),
      { redisStore: null, env: {} },
    );
    expect(noRedis.status).toBe(503);

    const noDb = await handleCreateReportPost(
      makeReportRequest({
        workloads: [CONFIDENTIAL_WORKLOAD],
        assumptions: DEFAULT_OPTIMIZATION_ASSUMPTIONS,
      }),
      {
        redisStore: createInMemoryTestRedisStore(),
        repository: null,
        env: {},
      },
    );
    expect(noDb.status).toBe(503);
  });

  it("refuses rollback deletion if another request already attached a lead to the report", async () => {
    const repository = createInMemoryTestRepository();
    const rawReport = calculateOptimizationReport([CONFIDENTIAL_WORKLOAD]);
    const sanitized = sanitizeReportForPublic(rawReport, {
      publicId: "sharedRollback12",
    });
    const stored = await repository.insertReport({
      publicId: "sharedRollback12",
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

    await repository.upsertLeadForReport({
      reportId: stored.id,
      name: "Bob",
      email: "bob@example.com",
      companyName: null,
      role: null,
      monthlySpendBand: null,
      currentMonthlyUsd: 360,
      estimatedMonthlySavingsUsd: 344,
      leadCategory: "standard_savings",
      requestedAction: "email_report",
      consentAccepted: true,
    });

    const deletedWhenReferenced = await repository.deleteReportIfOrphaned(stored.id);
    expect(deletedWhenReferenced).toBe(false);
    expect(repository.reportsByPublicId.size).toBe(1);
    expect(repository.leadsById.size).toBe(1);
  });
});
