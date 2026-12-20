import type { ModelPricingEntry } from "@/types/pricing";
import type {
  EffectiveTokenRates,
} from "@/lib/optimization/types";
import type {
  OptimizationAssumptions,
  WorkloadInput,
} from "@/types/workload";

export function resolveEffectiveRates(
  model: ModelPricingEntry,
  avgInputTokens: number,
  assumptions: OptimizationAssumptions,
): EffectiveTokenRates {
  if (
    model.pricingPer1M.inputUsd === null ||
    model.pricingPer1M.outputUsd === null
  ) {
    throw new Error(
      `Model ${model.id} does not have public input/output pricing rates`,
    );
  }

  let inputUsd = model.pricingPer1M.inputUsd;
  let outputUsd = model.pricingPer1M.outputUsd;
  let cachedInputReadUsd = model.pricingPer1M.cachedInputReadUsd;
  let cacheWriteShortUsd = model.pricingPer1M.cacheWriteShortUsd;
  let batchInputUsd = model.pricingPer1M.batchInputUsd;
  let batchOutputUsd = model.pricingPer1M.batchOutputUsd;

  let longContextApplied = false;
  let longContextNote: string | null = null;

  if (
    model.longContextThresholdTokens !== null &&
    avgInputTokens > model.longContextThresholdTokens
  ) {
    longContextApplied = true;
    if (model.provider === "openai") {
      // OpenAI >272k context band: 2x input & cached input, 1.5x output
      inputUsd *= 2;
      outputUsd *= 1.5;
      cachedInputReadUsd =
        cachedInputReadUsd !== null ? cachedInputReadUsd * 2 : null;
      cacheWriteShortUsd =
        cacheWriteShortUsd !== null ? cacheWriteShortUsd * 2 : null;
      batchInputUsd = batchInputUsd !== null ? batchInputUsd * 2 : null;
      batchOutputUsd = batchOutputUsd !== null ? batchOutputUsd * 1.5 : null;
      longContextNote = `Average input tokens (${avgInputTokens.toLocaleString("en-US")}) exceed OpenAI's 272k short-context threshold; 2x input / 1.5x output long-context rates applied.`;
    } else if (model.id === "claude-haiku-5-5") {
      // Anthropic Haiku 5.5 >100k input threshold: 5x base rates ($0.10 -> $0.50, $0.50 -> $2.50)
      inputUsd *= 5;
      outputUsd *= 5;
      cachedInputReadUsd =
        cachedInputReadUsd !== null ? cachedInputReadUsd * 5 : null;
      cacheWriteShortUsd =
        cacheWriteShortUsd !== null ? cacheWriteShortUsd * 5 : null;
      batchInputUsd = batchInputUsd !== null ? batchInputUsd * 5 : null;
      batchOutputUsd = batchOutputUsd !== null ? batchOutputUsd * 5 : null;
      longContextNote = `Average input tokens (${avgInputTokens.toLocaleString("en-US")}) exceed Claude Haiku 5.5's 100k input band; >100k rates ($0.50 in / $2.50 out) applied.`;
    }
  }

  let deepSeekOffPeakApplied = false;
  if (model.provider === "deepseek" && assumptions.useDeepSeekOffPeak) {
    deepSeekOffPeakApplied = true;
    inputUsd *= 0.5;
    outputUsd *= 0.5;
    cachedInputReadUsd =
      cachedInputReadUsd !== null ? cachedInputReadUsd * 0.5 : null;
    cacheWriteShortUsd =
      cacheWriteShortUsd !== null ? cacheWriteShortUsd * 0.5 : null;
  }

  return {
    inputUsd,
    outputUsd,
    cachedInputReadUsd,
    cacheWriteShortUsd,
    batchInputUsd,
    batchOutputUsd,
    longContextApplied,
    longContextNote,
    deepSeekOffPeakApplied,
  };
}

export function calculateBaseCostComponents(
  workload: Pick<
    WorkloadInput,
    "monthlyRequests" | "avgInputTokens" | "avgOutputTokens"
  >,
  rates: Pick<EffectiveTokenRates, "inputUsd" | "outputUsd">,
): {
  inputCostUsd: number;
  outputCostUsd: number;
  totalUsd: number;
} {
  const inputCostUsd =
    (workload.monthlyRequests * workload.avgInputTokens * rates.inputUsd) /
    1_000_000;
  const outputCostUsd =
    (workload.monthlyRequests * workload.avgOutputTokens * rates.outputUsd) /
    1_000_000;
  return {
    inputCostUsd,
    outputCostUsd,
    totalUsd: inputCostUsd + outputCostUsd,
  };
}
