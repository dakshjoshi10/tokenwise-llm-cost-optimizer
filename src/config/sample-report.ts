import { getModelById } from "@/lib/pricing/catalog";

export interface SampleWorkloadLineSpec {
  id: string;
  label: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  currentModelId: string;
  recommendedModelId: string;
  cachedInputShare: number;
  batchEligibleShare: number;
  changeSummary: string;
}

export interface ComputedSampleLine {
  id: string;
  label: string;
  requestsLabel: string;
  changeSummary: string;
  baselineMonthlyUsd: number;
  afterDowngradeUsd: number;
  downgradeSavingsUsd: number;
  cachingSavingsUsd: number;
  batchSavingsUsd: number;
  optimizedMonthlyUsd: number;
}

export interface SampleReportSummary {
  lines: ComputedSampleLine[];
  currentMonthlyUsd: number;
  optimizedWorkloadMonthlyUsd: number;
  workloadSavingsMonthlyUsd: number;
  meterlineDiscountRate: number;
  meterlineOptionalDiscountUsd: number;
  finalWithMeterlineMonthlyUsd: number;
  totalMonthlySavingsUsd: number;
  potentialAnnualSavingsUsd: number;
  levers: Array<{
    id: string;
    label: string;
    savingsUsd: number;
    shareOfTotalSavingsPct: number;
  }>;
}

export const SAMPLE_WORKLOAD_SPECS: readonly SampleWorkloadLineSpec[] = [
  {
    id: "support-chat",
    label: "Support chat",
    requestsPerMonth: 40_000,
    avgInputTokens: 2_000,
    avgOutputTokens: 400,
    currentModelId: "gpt-6.3-astra",
    recommendedModelId: "gpt-6.2-sol",
    cachedInputShare: 0.5,
    batchEligibleShare: 0,
    changeSummary: "gpt-6.3-astra -> gpt-6.2-sol + caching",
  },
  {
    id: "ticket-tagging",
    label: "Nightly ticket tagging",
    requestsPerMonth: 200_000,
    avgInputTokens: 600,
    avgOutputTokens: 50,
    currentModelId: "claude-sonnet-5-5",
    recommendedModelId: "claude-haiku-5-5",
    cachedInputShare: 0,
    batchEligibleShare: 1.0,
    changeSummary: "claude-sonnet-5-5 -> claude-haiku-5-5 + batch",
  },
] as const;

export const ASSUMED_METERLINE_DISCOUNT_RATE = 0.2;

function roundCents(value: number): number {
  return Math.round(value * 100) / 100;
}

function formatReqCount(requests: number): string {
  return `${Math.round(requests / 1000)}k req/mo`;
}

export function buildIllustrativeSampleReport(): SampleReportSummary {
  const lines: ComputedSampleLine[] = SAMPLE_WORKLOAD_SPECS.map((spec) => {
    const currentModel = getModelById(spec.currentModelId);
    const nextModel = getModelById(spec.recommendedModelId);

    if (
      !currentModel ||
      !nextModel ||
      currentModel.pricingPer1M.inputUsd === null ||
      currentModel.pricingPer1M.outputUsd === null ||
      nextModel.pricingPer1M.inputUsd === null ||
      nextModel.pricingPer1M.outputUsd === null
    ) {
      throw new Error(
        `Missing verified catalog pricing for sample spec ${spec.id}`,
      );
    }

    const inputMillions = (spec.requestsPerMonth * spec.avgInputTokens) / 1_000_000;
    const outputMillions = (spec.requestsPerMonth * spec.avgOutputTokens) / 1_000_000;

    const baselineMonthlyUsd = roundCents(
      inputMillions * currentModel.pricingPer1M.inputUsd +
        outputMillions * currentModel.pricingPer1M.outputUsd,
    );

    // Order of levers (non-double-counted):
    // 1. Model downgrade at standard list rates
    const afterDowngradeUsd = roundCents(
      inputMillions * nextModel.pricingPer1M.inputUsd +
        outputMillions * nextModel.pricingPer1M.outputUsd,
    );
    const downgradeSavingsUsd = roundCents(baselineMonthlyUsd - afterDowngradeUsd);

    // 2. Prompt caching applied only to the replacement model's input tokens
    let cachingSavingsUsd = 0;
    if (
      spec.cachedInputShare > 0 &&
      nextModel.caching.supported &&
      nextModel.pricingPer1M.cachedInputReadUsd !== null
    ) {
      const cachedMillions = inputMillions * spec.cachedInputShare;
      cachingSavingsUsd = roundCents(
        cachedMillions *
          (nextModel.pricingPer1M.inputUsd -
            nextModel.pricingPer1M.cachedInputReadUsd),
      );
    }
    const afterCachingUsd = roundCents(afterDowngradeUsd - cachingSavingsUsd);

    // 3. Batch processing applied to remaining spend after downgrade & caching
    let batchSavingsUsd = 0;
    if (spec.batchEligibleShare > 0 && nextModel.batch.supported) {
      batchSavingsUsd = roundCents(
        afterCachingUsd * spec.batchEligibleShare * nextModel.batch.discountRate,
      );
    }
    const optimizedMonthlyUsd = roundCents(afterCachingUsd - batchSavingsUsd);

    return {
      id: spec.id,
      label: spec.label,
      requestsLabel: formatReqCount(spec.requestsPerMonth),
      changeSummary: spec.changeSummary,
      baselineMonthlyUsd,
      afterDowngradeUsd,
      downgradeSavingsUsd,
      cachingSavingsUsd,
      batchSavingsUsd,
      optimizedMonthlyUsd,
    };
  });

  const currentMonthlyUsd = roundCents(
    lines.reduce((sum, l) => sum + l.baselineMonthlyUsd, 0),
  );
  const optimizedWorkloadMonthlyUsd = roundCents(
    lines.reduce((sum, l) => sum + l.optimizedMonthlyUsd, 0),
  );
  const workloadSavingsMonthlyUsd = roundCents(
    currentMonthlyUsd - optimizedWorkloadMonthlyUsd,
  );

  // 4. Assumed, optional Meterline committed-capacity discount (20% off remaining spend)
  const meterlineOptionalDiscountUsd = roundCents(
    optimizedWorkloadMonthlyUsd * ASSUMED_METERLINE_DISCOUNT_RATE,
  );
  const finalWithMeterlineMonthlyUsd = roundCents(
    optimizedWorkloadMonthlyUsd - meterlineOptionalDiscountUsd,
  );
  const totalMonthlySavingsUsd = roundCents(
    currentMonthlyUsd - finalWithMeterlineMonthlyUsd,
  );
  const potentialAnnualSavingsUsd = roundCents(totalMonthlySavingsUsd * 12);

  const downgradeTotal = roundCents(
    lines.reduce((sum, l) => sum + l.downgradeSavingsUsd, 0),
  );
  const cachingTotal = roundCents(
    lines.reduce((sum, l) => sum + l.cachingSavingsUsd, 0),
  );
  const batchTotal = roundCents(
    lines.reduce((sum, l) => sum + l.batchSavingsUsd, 0),
  );

  const rawLevers = [
    {
      id: "downgrade",
      label: "Model downgrade (task-matched tier)",
      savingsUsd: downgradeTotal,
    },
    {
      id: "caching",
      label: "Prompt caching (50% shared prefix)",
      savingsUsd: cachingTotal,
    },
    {
      id: "meterline",
      label: "Assumed Meterline capacity (optional 20%)",
      savingsUsd: meterlineOptionalDiscountUsd,
    },
    {
      id: "batch",
      label: "Batch processing (nightly tagging)",
      savingsUsd: batchTotal,
    },
  ];

  const levers = rawLevers.map((lever) => ({
    ...lever,
    shareOfTotalSavingsPct:
      totalMonthlySavingsUsd > 0
        ? Math.round((lever.savingsUsd / totalMonthlySavingsUsd) * 1000) / 10
        : 0,
  }));

  return {
    lines,
    currentMonthlyUsd,
    optimizedWorkloadMonthlyUsd,
    workloadSavingsMonthlyUsd,
    meterlineDiscountRate: ASSUMED_METERLINE_DISCOUNT_RATE,
    meterlineOptionalDiscountUsd,
    finalWithMeterlineMonthlyUsd,
    totalMonthlySavingsUsd,
    potentialAnnualSavingsUsd,
    levers,
  };
}
