import type { ModelPricingEntry } from "@/types/pricing";
import type { EffectiveTokenRates } from "@/lib/optimization/types";
import type { OptimizationAssumptions, WorkloadInput } from "@/types/workload";

export interface CachingEvaluation {
  eligible: boolean;
  fullTrafficSavingsUsd: number;
  realTimeSliceSavingsUsd: number;
  reasonIfIneligibleOrNote: string | null;
}

const CONSERVATIVE_UNKNOWN_FLOOR_TOKENS = 128;

export function evaluateCaching(
  workload: Pick<
    WorkloadInput,
    "monthlyRequests" | "avgInputTokens" | "repeatedPrefixPercent" | "batchEligiblePercent"
  >,
  model: ModelPricingEntry,
  rates: EffectiveTokenRates,
  assumptions: OptimizationAssumptions,
): CachingEvaluation {
  if (workload.repeatedPrefixPercent <= 0) {
    return {
      eligible: false,
      fullTrafficSavingsUsd: 0,
      realTimeSliceSavingsUsd: 0,
      reasonIfIneligibleOrNote: null,
    };
  }

  if (!model.caching.supported || rates.cachedInputReadUsd === null) {
    return {
      eligible: false,
      fullTrafficSavingsUsd: 0,
      realTimeSliceSavingsUsd: 0,
      reasonIfIneligibleOrNote: `${model.displayName} does not publish prompt caching discounts.`,
    };
  }

  const repeatedTokensPerReq =
    (workload.avgInputTokens * workload.repeatedPrefixPercent) / 100;

  if (
    model.caching.minPrefixTokens !== null &&
    repeatedTokensPerReq < model.caching.minPrefixTokens
  ) {
    return {
      eligible: false,
      fullTrafficSavingsUsd: 0,
      realTimeSliceSavingsUsd: 0,
      reasonIfIneligibleOrNote: `Estimated repeated prefix (${Math.round(repeatedTokensPerReq).toLocaleString("en-US")} tokens) is below ${model.displayName}'s ${model.caching.minPrefixTokens.toLocaleString("en-US")}-token cache minimum.`,
    };
  }

  if (
    model.caching.minPrefixTokens === null &&
    repeatedTokensPerReq < CONSERVATIVE_UNKNOWN_FLOOR_TOKENS
  ) {
    return {
      eligible: false,
      fullTrafficSavingsUsd: 0,
      realTimeSliceSavingsUsd: 0,
      reasonIfIneligibleOrNote: `Estimated repeated prefix (${Math.round(repeatedTokensPerReq).toLocaleString("en-US")} tokens) is too small to rely on implicit prefix caching (conservative 128-token minimum applied).`,
    };
  }

  const hitShare = assumptions.cacheHitRatePercent / 100;
  const missShare = 1 - hitShare;
  const writeRateUsd = rates.cacheWriteShortUsd ?? rates.inputUsd;

  // Conservative cache valuation: hitShare pays cached read rate; missShare pays full cache-write rate.
  const effectiveRepeatedRateUsd =
    hitShare * rates.cachedInputReadUsd + missShare * writeRateUsd;
  const netRateSavingsPer1M = rates.inputUsd - effectiveRepeatedRateUsd;
  if (netRateSavingsPer1M <= 0) {
    return {
      eligible: false,
      fullTrafficSavingsUsd: 0,
      realTimeSliceSavingsUsd: 0,
      reasonIfIneligibleOrNote: `At ${assumptions.cacheHitRatePercent}% cache hit rate, cache-write surcharges ($${writeRateUsd.toFixed(3)}/1M) offset read discounts on ${model.displayName}.`,
    };
  }

  const fullTrafficSavingsUsd =
    (workload.monthlyRequests * repeatedTokensPerReq * netRateSavingsPer1M) /
    1_000_000;

  const realTimeFraction = Math.max(0, 1 - workload.batchEligiblePercent / 100);
  const realTimeSliceSavingsUsd = fullTrafficSavingsUsd * realTimeFraction;

  return {
    eligible: true,
    fullTrafficSavingsUsd,
    realTimeSliceSavingsUsd,
    reasonIfIneligibleOrNote:
      model.caching.minPrefixTokens === null
        ? `${model.displayName} does not publish a fixed minimum cacheable prefix floor; actual hit rate depends on cache warmth.`
        : null,
  };
}
