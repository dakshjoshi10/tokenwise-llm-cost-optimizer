import { PRICING_CATALOG_VERIFIED_DATE, getModelById } from "@/lib/pricing/catalog";
import {
  DEFAULT_OPTIMIZATION_ASSUMPTIONS,
  OptimizerWorkspaceSchema,
} from "@/lib/validation/workload";
import { calculateBaseCostComponents } from "@/lib/optimization/baseline";
import {
  calculateMeterlineScenario,
  determineThresholdTier,
} from "@/lib/optimization/committed-capacity";
import { selectRecommendedAndAlternatives } from "@/lib/optimization/model-selection";
import {
  MODEL_BENCHMARK_PROFILES,
  getModelTaskTier,
  getQualityTierLabel,
} from "@/lib/optimization/model-tiers";
import { evaluateIntelligentRouting } from "@/lib/optimization/routing";
import type {
  OptimizationReport,
  WorkloadOptimizationResult,
} from "@/lib/optimization/types";
import type { OptimizationAssumptions, WorkloadInput } from "@/types/workload";

const LEVER_ORDER_EXPLANATION = [
  "1. Model Selection & Downgrade — Matches task category and quality constraint first so all downstream percentages run on the right base token rate.",
  "2. Prompt Caching — Applies verified cached-read vs write rates only to repeated input prefixes exceeding provider token minimums (with configured cache hit rate).",
  "3. Batch Processing — Applies provider async batch discounts strictly to remaining post-cache cost of batch-eligible requests (or picks the stronger single lever when caching and batch do not stack).",
  "4. Intelligent Routing — Routes the assumed routine share of 'Good enough' workloads to a task-eligible Tier 3 model using remaining post-cache/batch cost.",
  "5. Optional Meterline Committed Capacity — Applies an assumed flat 20% commercial discount strictly to remaining optimized spend, separated from baseline levers.",
];

function buildRecommendationSummary(
  changedModel: boolean,
  currentName: string,
  recommendedName: string,
  cachingSavingsUsd: number,
  batchSavingsUsd: number,
  routingSavingsUsd: number,
  routingTargetName: string | null,
  monthlySavingsUsd: number,
): string {
  if (monthlySavingsUsd <= 0.01) {
    return `Keep ${currentName}; no cheaper task-eligible model or unapplied caching/batch discount beats your current configuration.`;
  }

  const actions: string[] = [];
  if (changedModel) {
    actions.push(`move primary workload from ${currentName} to ${recommendedName}`);
  } else {
    actions.push(`stay on ${currentName}`);
  }
  if (cachingSavingsUsd > 0.01) {
    actions.push("enable prompt caching on the repeated prefix");
  }
  if (batchSavingsUsd > 0.01) {
    actions.push("shift eligible volume to async Batch API");
  }
  if (routingSavingsUsd > 0.01 && routingTargetName) {
    actions.push(`route routine prompts to ${routingTargetName}`);
  }

  const firstAction = actions[0] ?? `keep ${currentName}`;
  const formattedActions =
    actions.length <= 1
      ? firstAction
      : `${actions.slice(0, -1).join(", ")}, and ${actions[actions.length - 1] ?? ""}`;

  return `${formattedActions.charAt(0).toUpperCase()}${formattedActions.slice(1)} to save an estimated $${monthlySavingsUsd.toFixed(2)}/mo before optional committed capacity.`;
}

function optimizeSingleWorkload(
  workload: WorkloadInput,
  assumptions: OptimizationAssumptions,
): WorkloadOptimizationResult {
  const selection = selectRecommendedAndAlternatives(workload, assumptions);
  const currentEval = selection.currentEvaluation;
  const selectedEval = selection.selectedEvaluation;

  const baseComponents = calculateBaseCostComponents(
    workload,
    currentEval.effectiveRates,
  );
  const baselineMonthlyUsd = currentEval.baseMonthlyUsd;
  const downgradeSavingsUsd = selection.downgradeSavingsUsd;
  const costAfterDowngradeUsd = Math.max(
    0,
    baselineMonthlyUsd - downgradeSavingsUsd,
  );

  const cachingSavingsUsd = selectedEval.cachingSavingsUsd;
  const costAfterCachingUsd = Math.max(
    0,
    costAfterDowngradeUsd - cachingSavingsUsd,
  );

  const batchSavingsUsd = selectedEval.batchSavingsUsd;
  const costAfterBatchUsd = Math.max(0, costAfterCachingUsd - batchSavingsUsd);

  const routingOutcome = evaluateIntelligentRouting(
    workload,
    selectedEval,
    assumptions,
  );
  const routingSavingsUsd = routingOutcome.routingSavingsUsd;

  const optimizedMonthlyUsd = Math.max(
    0,
    costAfterBatchUsd - routingSavingsUsd,
  );
  const monthlySavingsUsd = Math.max(
    0,
    baselineMonthlyUsd - optimizedMonthlyUsd,
  );
  const annualSavingsUsd = monthlySavingsUsd * 12;
  const savingsPercent =
    baselineMonthlyUsd > 0
      ? Math.min(
          100,
          Math.max(0, (monthlySavingsUsd / baselineMonthlyUsd) * 100),
        )
      : 0;

  const meterline = calculateMeterlineScenario(
    baselineMonthlyUsd,
    optimizedMonthlyUsd,
  );

  const currentTier = getModelTaskTier(
    workload.taskCategory,
    currentEval.model.id,
  );
  const recommendedTier = getModelTaskTier(
    workload.taskCategory,
    selectedEval.model.id,
  );
  const recommendedProfile = MODEL_BENCHMARK_PROFILES[selectedEval.model.id];

  const qualityConsiderations: string[] = [
    "Benchmark placements indicate relative capability trends, not equivalent production accuracy. Evaluate 50-200 representative traces before deploying model changes.",
  ];
  if (recommendedProfile?.evidenceType === "docs_judgment") {
    qualityConsiderations.push(
      `${selectedEval.model.displayName} lacks a verified AA Intelligence Index v5 score (${recommendedProfile.evidenceNote}); treat its Tier 3 placement as provisional.`,
    );
  }
  if (selection.changedFromCurrent && currentTier !== recommendedTier) {
    qualityConsiderations.push(
      `Stepping down from ${getQualityTierLabel(currentTier)} (${currentEval.model.displayName}) to ${getQualityTierLabel(recommendedTier)} (${selectedEval.model.displayName}) trades peak reasoning headroom for lower unit cost.`,
    );
  }

  const assumptionsUsed: string[] = [
    `Effective cache hit rate assumed at ${assumptions.cacheHitRatePercent}% on the ${workload.repeatedPrefixPercent}% repeated input prefix.`,
  ];
  if (routingOutcome.recommendation.applied) {
    assumptionsUsed.push(routingOutcome.recommendation.reason);
  }
  if (
    currentEval.model.provider === "deepseek" ||
    selectedEval.model.provider === "deepseek"
  ) {
    assumptionsUsed.push(
      assumptions.useDeepSeekOffPeak
        ? "DeepSeek off-peak UTC rates applied (Mon-Fri 01:00-04:00 & 06:00-10:00 UTC)."
        : "DeepSeek standard peak rates applied (off-peak UTC schedule disabled).",
    );
  }

  const warnings: string[] = [];
  if (currentEval.effectiveRates.longContextNote) {
    warnings.push(`Baseline: ${currentEval.effectiveRates.longContextNote}`);
  }
  if (
    selection.changedFromCurrent &&
    selectedEval.effectiveRates.longContextNote
  ) {
    warnings.push(
      `Recommended model: ${selectedEval.effectiveRates.longContextNote}`,
    );
  }
  if (selectedEval.cachingWarning) {
    warnings.push(selectedEval.cachingWarning);
  }
  if (selectedEval.batchWarning) {
    warnings.push(selectedEval.batchWarning);
  }
  if (workload.batchEligiblePercent > 0 && batchSavingsUsd > 0) {
    warnings.push(
      `Batch processing introduces asynchronous turnaround latency (${selectedEval.model.batch.windowLabel}). Keep latency-critical calls real-time.`,
    );
  }

  const pricingSources = Array.from(
    new Set([
      currentEval.model.officialPricingUrl,
      selectedEval.model.officialPricingUrl,
      ...selection.topAlternatives.map((alt) => alt.officialPricingUrl),
    ]),
  );

  return {
    workload,
    currentModel: {
      id: currentEval.model.id,
      displayName: currentEval.model.displayName,
      provider: currentEval.model.provider,
      providerLabel: currentEval.model.providerLabel,
      tierForTask: currentTier,
      officialPricingUrl: currentEval.model.officialPricingUrl,
      limitations: currentEval.model.limitations,
    },
    recommendedModel: {
      id: selectedEval.model.id,
      displayName: selectedEval.model.displayName,
      provider: selectedEval.model.provider,
      providerLabel: selectedEval.model.providerLabel,
      tierForTask: recommendedTier,
      evidenceType: recommendedProfile?.evidenceType ?? "docs_judgment",
      aaIntelligenceIndex: recommendedProfile?.aaIntelligenceIndex ?? null,
      changedFromCurrent: selection.changedFromCurrent,
      officialPricingUrl: selectedEval.model.officialPricingUrl,
      limitations: selectedEval.model.limitations,
    },
    baselineInputCostUsd: baseComponents.inputCostUsd,
    baselineOutputCostUsd: baseComponents.outputCostUsd,
    baselineMonthlyUsd,
    costAfterDowngradeUsd,
    costAfterCachingUsd,
    costAfterBatchUsd,
    optimizedMonthlyUsd,
    monthlySavingsUsd,
    annualSavingsUsd,
    savingsPercent,
    meterlineMonthlyDiscountUsd: meterline.meterlineMonthlyDiscountUsd,
    spendWithMeterlineUsd: meterline.spendWithMeterlineUsd,
    monthlySavingsWithMeterlineUsd: meterline.monthlySavingsWithMeterlineUsd,
    annualSavingsWithMeterlineUsd: meterline.annualSavingsWithMeterlineUsd,
    levers: {
      downgradeSavingsUsd,
      cachingSavingsUsd,
      batchSavingsUsd,
      routingSavingsUsd,
    },
    routing: routingOutcome.recommendation,
    topAlternatives: selection.topAlternatives,
    recommendationSummary: buildRecommendationSummary(
      selection.changedFromCurrent,
      currentEval.model.displayName,
      selectedEval.model.displayName,
      cachingSavingsUsd,
      batchSavingsUsd,
      routingSavingsUsd,
      routingOutcome.recommendation.targetDisplayName,
      monthlySavingsUsd,
    ),
    qualityConsiderations,
    assumptionsUsed,
    unsupportedMechanisms: selectedEval.unsupportedMechanisms,
    warnings,
    pricingSources,
  };
}

export function calculateOptimizationReport(
  workloadsInput: WorkloadInput[],
  assumptionsInput: OptimizationAssumptions = DEFAULT_OPTIMIZATION_ASSUMPTIONS,
): OptimizationReport {
  const validated = OptimizerWorkspaceSchema.safeParse({
    workloads: workloadsInput,
    assumptions: assumptionsInput,
  });

  if (!validated.success) {
    const firstIssue = validated.error.issues[0];
    throw new Error(
      firstIssue
        ? `Invalid optimization input: ${firstIssue.message}`
        : "Invalid optimization input",
    );
  }

  const { workloads, assumptions } = validated.data;
  const workloadResults = workloads.map((workload) =>
    optimizeSingleWorkload(workload, assumptions),
  );

  let baselineMonthlyUsd = 0;
  let optimizedMonthlyUsd = 0;
  let downgradeSavingsUsd = 0;
  let cachingSavingsUsd = 0;
  let batchSavingsUsd = 0;
  let routingSavingsUsd = 0;

  for (const item of workloadResults) {
    baselineMonthlyUsd += item.baselineMonthlyUsd;
    optimizedMonthlyUsd += item.optimizedMonthlyUsd;
    downgradeSavingsUsd += item.levers.downgradeSavingsUsd;
    cachingSavingsUsd += item.levers.cachingSavingsUsd;
    batchSavingsUsd += item.levers.batchSavingsUsd;
    routingSavingsUsd += item.levers.routingSavingsUsd;
  }

  const monthlySavingsUsd = Math.max(
    0,
    baselineMonthlyUsd - optimizedMonthlyUsd,
  );
  const annualSavingsUsd = monthlySavingsUsd * 12;
  const savingsPercent =
    baselineMonthlyUsd > 0
      ? Math.min(
          100,
          Math.max(0, (monthlySavingsUsd / baselineMonthlyUsd) * 100),
        )
      : 0;

  const meterlineScenario = calculateMeterlineScenario(
    baselineMonthlyUsd,
    optimizedMonthlyUsd,
  );
  const thresholdTier = determineThresholdTier(monthlySavingsUsd);

  const referencedModelIds = new Set<string>();
  for (const item of workloadResults) {
    referencedModelIds.add(item.currentModel.id);
    referencedModelIds.add(item.recommendedModel.id);
    for (const alt of item.topAlternatives) {
      referencedModelIds.add(alt.modelId);
    }
    if (item.routing.targetModelId) {
      referencedModelIds.add(item.routing.targetModelId);
    }
  }

  const pricingSources = Array.from(referencedModelIds)
    .map((id) => getModelById(id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m))
    .map((m) => ({
      providerLabel: m.providerLabel,
      modelDisplayName: m.displayName,
      modelId: m.id,
      officialPricingUrl: m.officialPricingUrl,
      checkedAt: m.checkedAt,
    }));

  return {
    catalogVerifiedDate: PRICING_CATALOG_VERIFIED_DATE,
    generatedAt: new Date().toISOString(),
    assumptions,
    leverOrder: LEVER_ORDER_EXPLANATION,
    baselineMonthlyUsd,
    optimizedMonthlyUsd,
    monthlySavingsUsd,
    annualSavingsUsd,
    savingsPercent,
    meterlineScenario,
    levers: {
      downgradeSavingsUsd,
      cachingSavingsUsd,
      batchSavingsUsd,
      routingSavingsUsd,
    },
    thresholdTier,
    workloadResults,
    pricingSources,
    notes: [
      "All calculations are deterministic using published provider list rates verified on 2026-12-18.",
      "Optimization levers run sequentially on remaining expenditure to prevent double-counting.",
      "Savings are estimates, not guarantees; validate model substitutions on your own production traces.",
    ],
  };
}
