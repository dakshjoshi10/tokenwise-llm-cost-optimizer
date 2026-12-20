import { getEngineModels } from "@/lib/pricing/catalog";
import { evaluateCandidateOnWorkload } from "@/lib/optimization/batch";
import {
  MODEL_BENCHMARK_PROFILES,
  getModelTaskTier,
} from "@/lib/optimization/model-tiers";
import type {
  CandidateEvaluation,
  RoutingRecommendation,
} from "@/lib/optimization/types";
import type { OptimizationAssumptions, WorkloadInput } from "@/types/workload";

export interface RoutingEvaluationOutcome {
  routingSavingsUsd: number;
  recommendation: RoutingRecommendation;
}

/**
 * Evaluates deterministic intelligent routing ONLY on remaining post-downgrade,
 * post-caching, post-batch spend (`activeEvaluation.netMonthlyUsd`) so savings
 * never double-count Step 1 model selection or caching/batch discounts.
 */
export function evaluateIntelligentRouting(
  workload: WorkloadInput,
  activeEvaluation: CandidateEvaluation,
  assumptions: OptimizationAssumptions,
): RoutingEvaluationOutcome {
  if (workload.qualityRequirement === "must_stay_frontier") {
    return {
      routingSavingsUsd: 0,
      recommendation: {
        applied: false,
        targetModelId: null,
        targetDisplayName: null,
        targetProviderLabel: null,
        routedRequestSharePercent: 0,
        reason:
          "Routing disabled because workload requires Tier 1 frontier quality on 100% of requests.",
      },
    };
  }

  if (workload.qualityRequirement === "cheapest_that_works") {
    return {
      routingSavingsUsd: 0,
      recommendation: {
        applied: false,
        targetModelId: null,
        targetDisplayName: null,
        targetProviderLabel: null,
        routedRequestSharePercent: 0,
        reason:
          "100% of traffic is already eligible for budget-tier model selection; separate partial routing would double-count.",
      },
    };
  }

  const routingSharePercent = assumptions.routingSplitPercent;
  if (routingSharePercent <= 0) {
    return {
      routingSavingsUsd: 0,
      recommendation: {
        applied: false,
        targetModelId: null,
        targetDisplayName: null,
        targetProviderLabel: null,
        routedRequestSharePercent: 0,
        reason: "Routing split assumption set to 0%.",
      },
    };
  }

  const requiredTokens = workload.avgInputTokens + workload.avgOutputTokens;
  const routingFraction = routingSharePercent / 100;

  // Under "good_enough", primary traffic stays on Tier 1/2 (`activeEvaluation`),
  // while the assumed simple fraction routes only to benchmark-verified [B] Tier 3 targets.
  const eligibleTier3Targets = getEngineModels()
    .filter((candidate) => {
      if (candidate.id === activeEvaluation.model.id) return false;
      if (candidate.contextWindowTokens < requiredTokens) return false;
      if (
        MODEL_BENCHMARK_PROFILES[candidate.id]?.evidenceType !== "benchmark"
      ) {
        return false;
      }
      const tier = getModelTaskTier(workload.taskCategory, candidate.id);
      return tier === "tier3_budget";
    })
    .map((candidate) =>
      evaluateCandidateOnWorkload(workload, candidate, assumptions),
    )
    .filter(
      (candidateEval) =>
        candidateEval.netMonthlyUsd < activeEvaluation.netMonthlyUsd - 1e-6,
    )
    .sort((a, b) => a.netMonthlyUsd - b.netMonthlyUsd);

  const cheapestTarget = eligibleTier3Targets[0];
  if (!cheapestTarget) {
    return {
      routingSavingsUsd: 0,
      recommendation: {
        applied: false,
        targetModelId: null,
        targetDisplayName: null,
        targetProviderLabel: null,
        routedRequestSharePercent: 0,
        reason:
          "No strictly cheaper task-eligible Tier 3 routing target exists (or current model is already cheaper).",
      },
    };
  }

  const activeSliceCost = activeEvaluation.netMonthlyUsd * routingFraction;
  const targetSliceCost = cheapestTarget.netMonthlyUsd * routingFraction;
  const routingSavingsUsd = Math.max(0, activeSliceCost - targetSliceCost);

  if (routingSavingsUsd <= 1e-6) {
    return {
      routingSavingsUsd: 0,
      recommendation: {
        applied: false,
        targetModelId: null,
        targetDisplayName: null,
        targetProviderLabel: null,
        routedRequestSharePercent: 0,
        reason:
          "Remaining post-cache/batch cost on primary model is already as cheap as budget routing.",
      },
    };
  }

  return {
    routingSavingsUsd,
    recommendation: {
      applied: true,
      targetModelId: cheapestTarget.model.id,
      targetDisplayName: cheapestTarget.model.displayName,
      targetProviderLabel: cheapestTarget.model.providerLabel,
      routedRequestSharePercent: routingSharePercent,
      reason: `Assumes ${routingSharePercent}% of routine requests can route to ${cheapestTarget.model.displayName} after primary optimization, saving $${routingSavingsUsd.toFixed(2)}/mo on remaining spend.`,
    },
  };
}
