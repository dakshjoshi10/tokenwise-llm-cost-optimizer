import type { ModelPricingEntry } from "@/types/pricing";
import type { CandidateEvaluation } from "@/lib/optimization/types";
import type { OptimizationAssumptions, WorkloadInput } from "@/types/workload";
import {
  calculateBaseCostComponents,
  resolveEffectiveRates,
} from "@/lib/optimization/baseline";
import { evaluateCaching } from "@/lib/optimization/caching";

/**
 * Evaluates a single candidate model on the workload, applying Prompt Caching
 * and Batch Processing sequentially without ever double-counting overlapping slices.
 */
export function evaluateCandidateOnWorkload(
  workload: WorkloadInput,
  model: ModelPricingEntry,
  assumptions: OptimizationAssumptions,
): CandidateEvaluation {
  const rates = resolveEffectiveRates(model, workload.avgInputTokens, assumptions);
  const base = calculateBaseCostComponents(workload, rates);
  const caching = evaluateCaching(workload, model, rates, assumptions);

  const batchFraction = Math.min(
    1,
    Math.max(0, workload.batchEligiblePercent / 100),
  );
  const hasBatchDiscount =
    batchFraction > 0 &&
    model.batch.supported &&
    model.batch.discountRate > 0 &&
    rates.batchInputUsd !== null &&
    rates.batchOutputUsd !== null;

  const unsupportedMechanisms: string[] = [];
  let cachingSavingsUsd = 0;
  let batchSavingsUsd = 0;
  let batchWarning: string | null = null;
  let cachingWarning: string | null = caching.reasonIfIneligibleOrNote;

  if (workload.repeatedPrefixPercent > 0 && !model.caching.supported) {
    unsupportedMechanisms.push("Prompt caching (unsupported by model)");
  }
  if (
    workload.batchEligiblePercent > 0 &&
    (!model.batch.supported || model.batch.discountRate === 0)
  ) {
    unsupportedMechanisms.push(
      model.batch.supported
        ? `Batch discount (0% text discount on ${model.providerLabel})`
        : `Batch API (unsupported on ${model.providerLabel})`,
    );
    batchWarning = !model.batch.supported
      ? `${model.providerLabel} does not offer a Batch API; batch savings set to $0.`
      : `${model.providerLabel} text Batch API runs at standard list rates (0% discount).`;
  }

  if (!hasBatchDiscount) {
    // Only caching can apply cleanly across 100% of requests
    cachingSavingsUsd = caching.fullTrafficSavingsUsd;
    batchSavingsUsd = 0;
  } else if (model.caching.stacksWithBatch) {
    // Provider supports stacking (OpenAI, Anthropic, Gemini):
    // Step 2: Caching reduces input cost across 100% of eligible requests.
    // Step 3: Batch discount applies strictly to the REMAINING post-cache cost of batch-eligible requests.
    cachingSavingsUsd = caching.fullTrafficSavingsUsd;
    const costAfterCaching = base.totalUsd - cachingSavingsUsd;
    batchSavingsUsd =
      costAfterCaching * batchFraction * model.batch.discountRate;
  } else {
    // Non-stacking provider (Mistral Large 4, Groq GPT-OSS):
    // Real-time slice receives caching; batch-eligible slice takes the single stronger lever (never both).
    const realtimeCachingSavings = caching.realTimeSliceSavingsUsd;
    const batchSliceCachingSavings =
      caching.fullTrafficSavingsUsd - realtimeCachingSavings;
    const batchSliceListCost = base.totalUsd * batchFraction;
    const batchSliceDiscountSavings =
      batchSliceListCost * model.batch.discountRate;

    if (batchSliceDiscountSavings >= batchSliceCachingSavings) {
      cachingSavingsUsd = realtimeCachingSavings;
      batchSavingsUsd = batchSliceDiscountSavings;
      if (caching.eligible && workload.repeatedPrefixPercent > 0) {
        const note = `${model.providerLabel} does not stack prompt caching with Batch; the ${workload.batchEligiblePercent}% batch slice takes the 50% batch discount instead of caching to avoid double-counting.`;
        cachingWarning = cachingWarning ? `${cachingWarning} ${note}` : note;
      }
    } else {
      cachingSavingsUsd = caching.fullTrafficSavingsUsd;
      batchSavingsUsd = 0;
      batchWarning = `${model.providerLabel} does not stack caching with Batch, and high cache savings exceeded the batch discount on this workload.`;
    }
  }

  const costAfterCachingUsd = Math.max(0, base.totalUsd - cachingSavingsUsd);
  const costAfterBatchUsd = Math.max(
    0,
    costAfterCachingUsd - batchSavingsUsd,
  );

  return {
    model,
    effectiveRates: rates,
    baseMonthlyUsd: base.totalUsd,
    costAfterCachingUsd,
    costAfterBatchUsd,
    netMonthlyUsd: costAfterBatchUsd,
    cachingApplied: cachingSavingsUsd > 0,
    cachingSavingsUsd,
    batchSavingsUsd,
    cachingWarning,
    batchWarning,
    unsupportedMechanisms,
  };
}
