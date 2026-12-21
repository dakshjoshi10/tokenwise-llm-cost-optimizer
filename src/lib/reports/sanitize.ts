import { z } from "zod";
import type { OptimizationReport } from "@/lib/optimization/types";
import { TASK_CATEGORY_OPTIONS } from "@/lib/validation/workload";
import type { TaskCategory } from "@/types/workload";

export const PUBLIC_REPORT_SCHEMA_VERSION = 1 as const;
export const PRICING_CATALOG_VERSION = "2026-12-18.v1" as const;

const SafeAlternativeSchema = z
  .object({
    modelId: z.string(),
    displayName: z.string(),
    providerLabel: z.string(),
    tierForTask: z.enum([
      "tier1_frontier",
      "tier2_strong",
      "tier3_budget",
      "excluded",
    ]),
    evidenceType: z.enum(["benchmark", "docs_judgment", "excluded"]),
    aaIntelligenceIndex: z.number().nullable(),
    estimatedMonthlyUsd: z.number().nonnegative(),
    estimatedMonthlySavingsUsd: z.number().nonnegative(),
    estimatedSavingsPercent: z.number().min(0).max(100),
    tradeoffNote: z.string(),
    limitations: z.string(),
    officialPricingUrl: z.string().url(),
  })
  .strict();

export const SanitizedWorkloadSnapshotSchema = z
  .object({
    label: z.string(),
    taskCategory: z.enum([
      "chat",
      "classification_extraction",
      "summarization",
      "code_generation",
      "rag_qa",
      "agentic_multistep",
    ]),
    qualityRequirement: z.enum([
      "must_stay_frontier",
      "good_enough",
      "cheapest_that_works",
    ]),
    monthlyRequests: z.number().int().positive(),
    avgInputTokens: z.number().int().positive(),
    avgOutputTokens: z.number().int().nonnegative(),
    repeatedPrefixPercent: z.number().min(0).max(100),
    batchEligiblePercent: z.number().min(0).max(100),
    currentModelDisplayName: z.string(),
    currentModelId: z.string(),
    currentProviderLabel: z.string(),
    recommendedModelDisplayName: z.string(),
    recommendedModelId: z.string(),
    recommendedProviderLabel: z.string(),
    recommendedEvidenceType: z.enum(["benchmark", "docs_judgment", "excluded"]),
    recommendedAaIndex: z.number().nullable(),
    baselineMonthlyUsd: z.number().nonnegative(),
    optimizedMonthlyUsd: z.number().nonnegative(),
    monthlySavingsUsd: z.number().nonnegative(),
    annualSavingsUsd: z.number().nonnegative(),
    savingsPercent: z.number().min(0).max(100),
    spendWithMeterlineUsd: z.number().nonnegative(),
    monthlySavingsWithMeterlineUsd: z.number().nonnegative(),
    annualSavingsWithMeterlineUsd: z.number().nonnegative(),
    levers: z
      .object({
        downgradeSavingsUsd: z.number().nonnegative(),
        cachingSavingsUsd: z.number().nonnegative(),
        batchSavingsUsd: z.number().nonnegative(),
        routingSavingsUsd: z.number().nonnegative(),
      })
      .strict(),
    routingApplied: z.boolean(),
    routingReason: z.string(),
    recommendationSummary: z.string(),
    topAlternatives: z.array(SafeAlternativeSchema).max(3),
    qualityConsiderations: z.array(z.string()),
    assumptionsUsed: z.array(z.string()),
    unsupportedMechanisms: z.array(z.string()),
    warnings: z.array(z.string()),
  })
  .strict();

export const SanitizedPublicReportSchema = z
  .object({
    publicId: z.string().regex(/^[A-Za-z0-9_-]{12,32}$/),
    schemaVersion: z.literal(PUBLIC_REPORT_SCHEMA_VERSION),
    pricingCatalogVersion: z.string(),
    pricingVerifiedDate: z.string(),
    createdAt: z.string(),
    assumptions: z
      .object({
        cacheHitRatePercent: z.number().min(0).max(100),
        requestsPerCacheWrite: z.number().min(1).max(10_000),
        routingSplitPercent: z.number().min(0).max(50),
        useDeepSeekOffPeak: z.boolean(),
      })
      .strict(),
    leverOrder: z.array(z.string()),
    baselineMonthlyUsd: z.number().nonnegative(),
    optimizedMonthlyUsd: z.number().nonnegative(),
    monthlySavingsUsd: z.number().nonnegative(),
    annualSavingsUsd: z.number().nonnegative(),
    savingsPercent: z.number().min(0).max(100),
    meterlineScenario: z
      .object({
        isAssumedCommercialScenario: z.literal(true),
        discountRate: z.literal(0.2),
        meterlineMonthlyDiscountUsd: z.number().nonnegative(),
        spendWithMeterlineUsd: z.number().nonnegative(),
        monthlySavingsWithMeterlineUsd: z.number().nonnegative(),
        annualSavingsWithMeterlineUsd: z.number().nonnegative(),
        savingsPercentWithMeterline: z.number().min(0).max(100),
        disclaimer: z.string(),
      })
      .strict(),
    levers: z
      .object({
        downgradeSavingsUsd: z.number().nonnegative(),
        cachingSavingsUsd: z.number().nonnegative(),
        batchSavingsUsd: z.number().nonnegative(),
        routingSavingsUsd: z.number().nonnegative(),
      })
      .strict(),
    thresholdTier: z.enum([
      "high_savings",
      "standard_savings",
      "low_savings",
      "already_efficient",
    ]),
    workloads: z.array(SanitizedWorkloadSnapshotSchema).min(1),
    pricingSources: z.array(
      z
        .object({
          providerLabel: z.string(),
          modelDisplayName: z.string(),
          modelId: z.string(),
          officialPricingUrl: z.string().url(),
          checkedAt: z.string(),
        })
        .strict(),
    ),
    notes: z.array(z.string()),
  })
  .strict();

export type SanitizedWorkloadSnapshot = z.infer<
  typeof SanitizedWorkloadSnapshotSchema
>;
export type SanitizedPublicReport = z.infer<typeof SanitizedPublicReportSchema>;

function getTaskLabel(taskCategory: TaskCategory): string {
  return (
    TASK_CATEGORY_OPTIONS.find((t) => t.value === taskCategory)?.label ??
    taskCategory
  );
}

/**
 * Generates an allowlist-only public workload label (`Workload N — <Task Label>`)
 * so confidential customer/company identifiers inside user-supplied workload
 * names never leak onto public report pages or Open Graph cards.
 */
export function buildSafePublicWorkloadLabel(
  index: number,
  taskCategory: TaskCategory,
): string {
  return `Workload ${index + 1} — ${getTaskLabel(taskCategory)}`;
}

/**
 * Allowlist sanitizer transforming an internal OptimizationReport into a strictly
 * PII-free immutable public report snapshot.
 */
export function sanitizeReportForPublic(
  report: OptimizationReport,
  meta: {
    publicId: string;
    createdAt?: string;
    pricingCatalogVersion?: string;
  },
): SanitizedPublicReport {
  const createdAt = meta.createdAt ?? new Date().toISOString();
  const pricingCatalogVersion =
    meta.pricingCatalogVersion ?? PRICING_CATALOG_VERSION;

  const workloads: SanitizedWorkloadSnapshot[] = report.workloadResults.map(
    (item, idx) => ({
      label: buildSafePublicWorkloadLabel(idx, item.workload.taskCategory),
      taskCategory: item.workload.taskCategory,
      qualityRequirement: item.workload.qualityRequirement,
      monthlyRequests: item.workload.monthlyRequests,
      avgInputTokens: item.workload.avgInputTokens,
      avgOutputTokens: item.workload.avgOutputTokens,
      repeatedPrefixPercent: item.workload.repeatedPrefixPercent,
      batchEligiblePercent: item.workload.batchEligiblePercent,
      currentModelDisplayName: item.currentModel.displayName,
      currentModelId: item.currentModel.id,
      currentProviderLabel: item.currentModel.providerLabel,
      recommendedModelDisplayName: item.recommendedModel.displayName,
      recommendedModelId: item.recommendedModel.id,
      recommendedProviderLabel: item.recommendedModel.providerLabel,
      recommendedEvidenceType: item.recommendedModel.evidenceType,
      recommendedAaIndex: item.recommendedModel.aaIntelligenceIndex,
      baselineMonthlyUsd: item.baselineMonthlyUsd,
      optimizedMonthlyUsd: item.optimizedMonthlyUsd,
      monthlySavingsUsd: item.monthlySavingsUsd,
      annualSavingsUsd: item.annualSavingsUsd,
      savingsPercent: item.savingsPercent,
      spendWithMeterlineUsd: item.spendWithMeterlineUsd,
      monthlySavingsWithMeterlineUsd: item.monthlySavingsWithMeterlineUsd,
      annualSavingsWithMeterlineUsd: item.annualSavingsWithMeterlineUsd,
      levers: {
        downgradeSavingsUsd: item.levers.downgradeSavingsUsd,
        cachingSavingsUsd: item.levers.cachingSavingsUsd,
        batchSavingsUsd: item.levers.batchSavingsUsd,
        routingSavingsUsd: item.levers.routingSavingsUsd,
      },
      routingApplied: item.routing.applied,
      routingReason: item.routing.reason,
      recommendationSummary: item.recommendationSummary,
      topAlternatives: item.topAlternatives.map((alt) => ({
        modelId: alt.modelId,
        displayName: alt.displayName,
        providerLabel: alt.providerLabel,
        tierForTask: alt.tierForTask,
        evidenceType: alt.evidenceType,
        aaIntelligenceIndex: alt.aaIntelligenceIndex,
        estimatedMonthlyUsd: alt.estimatedMonthlyUsd,
        estimatedMonthlySavingsUsd: alt.estimatedMonthlySavingsUsd,
        estimatedSavingsPercent: alt.estimatedSavingsPercent,
        tradeoffNote: alt.tradeoffNote,
        limitations: alt.limitations,
        officialPricingUrl: alt.officialPricingUrl,
      })),
      qualityConsiderations: [...item.qualityConsiderations],
      assumptionsUsed: [...item.assumptionsUsed],
      unsupportedMechanisms: [...item.unsupportedMechanisms],
      warnings: [...item.warnings],
    }),
  );

  return SanitizedPublicReportSchema.parse({
    publicId: meta.publicId,
    schemaVersion: PUBLIC_REPORT_SCHEMA_VERSION,
    pricingCatalogVersion,
    pricingVerifiedDate: report.catalogVerifiedDate,
    createdAt,
    assumptions: {
      cacheHitRatePercent: report.assumptions.cacheHitRatePercent,
      requestsPerCacheWrite: report.assumptions.requestsPerCacheWrite,
      routingSplitPercent: report.assumptions.routingSplitPercent,
      useDeepSeekOffPeak: report.assumptions.useDeepSeekOffPeak,
    },
    leverOrder: [...report.leverOrder],
    baselineMonthlyUsd: report.baselineMonthlyUsd,
    optimizedMonthlyUsd: report.optimizedMonthlyUsd,
    monthlySavingsUsd: report.monthlySavingsUsd,
    annualSavingsUsd: report.annualSavingsUsd,
    savingsPercent: report.savingsPercent,
    meterlineScenario: {
      isAssumedCommercialScenario: report.meterlineScenario.isAssumedCommercialScenario,
      discountRate: report.meterlineScenario.discountRate,
      meterlineMonthlyDiscountUsd: report.meterlineScenario.meterlineMonthlyDiscountUsd,
      spendWithMeterlineUsd: report.meterlineScenario.spendWithMeterlineUsd,
      monthlySavingsWithMeterlineUsd: report.meterlineScenario.monthlySavingsWithMeterlineUsd,
      annualSavingsWithMeterlineUsd: report.meterlineScenario.annualSavingsWithMeterlineUsd,
      savingsPercentWithMeterline: report.meterlineScenario.savingsPercentWithMeterline,
      disclaimer: report.meterlineScenario.disclaimer,
    },
    levers: {
      downgradeSavingsUsd: report.levers.downgradeSavingsUsd,
      cachingSavingsUsd: report.levers.cachingSavingsUsd,
      batchSavingsUsd: report.levers.batchSavingsUsd,
      routingSavingsUsd: report.levers.routingSavingsUsd,
    },
    thresholdTier: report.thresholdTier,
    workloads,
    pricingSources: report.pricingSources.map((src) => ({
      providerLabel: src.providerLabel,
      modelDisplayName: src.modelDisplayName,
      modelId: src.modelId,
      officialPricingUrl: src.officialPricingUrl,
      checkedAt: src.checkedAt,
    })),
    notes: [...report.notes],
  });
}
