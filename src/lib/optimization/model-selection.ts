import { getEngineModels, getModelById } from "@/lib/pricing/catalog";
import { evaluateCandidateOnWorkload } from "@/lib/optimization/batch";
import {
  MODEL_BENCHMARK_PROFILES,
  getModelTaskTier,
  getQualityTierLabel,
  isTierAllowedForQuality,
} from "@/lib/optimization/model-tiers";
import type {
  AlternativeModelOption,
  CandidateEvaluation,
} from "@/lib/optimization/types";
import type { OptimizationAssumptions, WorkloadInput } from "@/types/workload";

export interface ModelSelectionOutcome {
  currentEvaluation: CandidateEvaluation;
  selectedEvaluation: CandidateEvaluation;
  changedFromCurrent: boolean;
  downgradeSavingsUsd: number;
  topAlternatives: AlternativeModelOption[];
}

function buildTradeoffNote(
  currentEval: CandidateEvaluation,
  candidateEval: CandidateEvaluation,
  workload: WorkloadInput,
): string {
  const tier = getModelTaskTier(workload.taskCategory, candidateEval.model.id);
  const currentTier = getModelTaskTier(
    workload.taskCategory,
    currentEval.model.id,
  );
  const profile = MODEL_BENCHMARK_PROFILES[candidateEval.model.id];
  const scoreText =
    profile && profile.aaIntelligenceIndex !== null
      ? `AA Index ${profile.aaIntelligenceIndex}`
      : "unscored on AA v5 [provisional]";

  const parts: string[] = [
    `${getQualityTierLabel(tier)} (${scoreText})`,
  ];

  if (tier !== currentTier) {
    parts.push("steps down a quality tier — evaluate 50-200 production traces");
  } else {
    parts.push("same task quality tier at lower token rate");
  }

  if (
    workload.repeatedPrefixPercent > 0 &&
    !candidateEval.model.caching.supported
  ) {
    parts.push("no prompt caching support");
  }
  if (
    workload.batchEligiblePercent > 0 &&
    (!candidateEval.model.batch.supported ||
      candidateEval.model.batch.discountRate === 0)
  ) {
    parts.push("no batch discount");
  }

  return parts.join("; ");
}

function compareEvaluations(
  a: CandidateEvaluation,
  b: CandidateEvaluation,
): number {
  const netDiff = a.netMonthlyUsd - b.netMonthlyUsd;
  if (Math.abs(netDiff) > 1e-6) return netDiff;

  const baseDiff = a.baseMonthlyUsd - b.baseMonthlyUsd;
  if (Math.abs(baseDiff) > 1e-6) return baseDiff;

  const aScore =
    MODEL_BENCHMARK_PROFILES[a.model.id]?.aaIntelligenceIndex ?? -1;
  const bScore =
    MODEL_BENCHMARK_PROFILES[b.model.id]?.aaIntelligenceIndex ?? -1;
  if (bScore !== aScore) return bScore - aScore;

  return a.model.id.localeCompare(b.model.id);
}

export function selectRecommendedAndAlternatives(
  workload: WorkloadInput,
  assumptions: OptimizationAssumptions,
): ModelSelectionOutcome {
  const currentModel = getModelById(workload.modelId);
  if (!currentModel || !currentModel.includedInEngine) {
    throw new Error(
      `Model ${workload.modelId} is missing or excluded from the verified pricing catalog`,
    );
  }

  const currentEval = evaluateCandidateOnWorkload(
    workload,
    currentModel,
    assumptions,
  );

  const requiredTokens = workload.avgInputTokens + workload.avgOutputTokens;
  const eligibleCandidates = getEngineModels()
    .filter((candidate) => {
      if (candidate.contextWindowTokens < requiredTokens) return false;
      const tier = getModelTaskTier(workload.taskCategory, candidate.id);
      return isTierAllowedForQuality(workload.qualityRequirement, tier);
    })
    .map((candidate) =>
      evaluateCandidateOnWorkload(workload, candidate, assumptions),
    )
    .sort(compareEvaluations);

  // Only recommend switching to a different model if:
  // 1. It is backed by benchmark evidence (`evidenceType === "benchmark"` — never unscored [D] models),
  // 2. Its base cost is <= current baseline (ensures Step 1 downgradeSavingsUsd >= 0), and
  // 3. Its net post-cache/batch cost beats staying on the current model.
  const cheaperSwitchCandidates = eligibleCandidates.filter(
    (candidate) =>
      candidate.model.id !== currentEval.model.id &&
      MODEL_BENCHMARK_PROFILES[candidate.model.id]?.evidenceType ===
        "benchmark" &&
      candidate.baseMonthlyUsd <= currentEval.baseMonthlyUsd + 1e-9 &&
      candidate.netMonthlyUsd < currentEval.netMonthlyUsd - 1e-6,
  );

  const bestCandidate = cheaperSwitchCandidates[0] ?? currentEval;
  const changedFromCurrent = bestCandidate.model.id !== currentEval.model.id;
  const downgradeSavingsUsd = changedFromCurrent
    ? Math.max(0, currentEval.baseMonthlyUsd - bestCandidate.baseMonthlyUsd)
    : 0;

  // Build up to 3 eligible benchmark-backed alternatives cheaper than current net spend
  const alternativePool = eligibleCandidates
    .filter(
      (candidate) =>
        candidate.model.id !== currentEval.model.id &&
        MODEL_BENCHMARK_PROFILES[candidate.model.id]?.evidenceType ===
          "benchmark" &&
        candidate.netMonthlyUsd <= currentEval.netMonthlyUsd + 1e-6,
    )
    .slice(0, 3);

  const topAlternatives: AlternativeModelOption[] = alternativePool.map(
    (candidate) => {
      const profile = MODEL_BENCHMARK_PROFILES[candidate.model.id];
      const tier = getModelTaskTier(workload.taskCategory, candidate.model.id);
      const estSavings = Math.max(
        0,
        currentEval.baseMonthlyUsd - candidate.netMonthlyUsd,
      );
      const estSavingsPct =
        currentEval.baseMonthlyUsd > 0
          ? (estSavings / currentEval.baseMonthlyUsd) * 100
          : 0;

      return {
        modelId: candidate.model.id,
        displayName: candidate.model.displayName,
        provider: candidate.model.provider,
        providerLabel: candidate.model.providerLabel,
        tierForTask: tier,
        evidenceType: profile?.evidenceType ?? "docs_judgment",
        aaIntelligenceIndex: profile?.aaIntelligenceIndex ?? null,
        estimatedMonthlyUsd: candidate.netMonthlyUsd,
        estimatedMonthlySavingsUsd: estSavings,
        estimatedSavingsPercent: estSavingsPct,
        tradeoffNote: buildTradeoffNote(currentEval, candidate, workload),
        limitations: candidate.model.limitations,
        officialPricingUrl: candidate.model.officialPricingUrl,
      };
    },
  );

  return {
    currentEvaluation: currentEval,
    selectedEvaluation: bestCandidate,
    changedFromCurrent,
    downgradeSavingsUsd,
    topAlternatives,
  };
}
