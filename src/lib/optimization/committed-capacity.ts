import type { ThresholdTier } from "@/lib/optimization/types";

export const METERLINE_COMMITTED_DISCOUNT_RATE = 0.2 as const;

export function calculateMeterlineScenario(
  baselineMonthlyUsd: number,
  optimizedMonthlyUsd: number,
) {
  const meterlineMonthlyDiscountUsd =
    optimizedMonthlyUsd * METERLINE_COMMITTED_DISCOUNT_RATE;
  const spendWithMeterlineUsd = Math.max(
    0,
    optimizedMonthlyUsd - meterlineMonthlyDiscountUsd,
  );
  const monthlySavingsWithMeterlineUsd = Math.max(
    0,
    baselineMonthlyUsd - spendWithMeterlineUsd,
  );
  const annualSavingsWithMeterlineUsd = monthlySavingsWithMeterlineUsd * 12;
  const savingsPercentWithMeterline =
    baselineMonthlyUsd > 0
      ? Math.min(
          100,
          Math.max(0, (monthlySavingsWithMeterlineUsd / baselineMonthlyUsd) * 100),
        )
      : 0;

  return {
    isAssumedCommercialScenario: true as const,
    discountRate: METERLINE_COMMITTED_DISCOUNT_RATE,
    meterlineMonthlyDiscountUsd,
    spendWithMeterlineUsd,
    monthlySavingsWithMeterlineUsd,
    annualSavingsWithMeterlineUsd,
    savingsPercentWithMeterline,
    disclaimer:
      "Assumed optional commercial scenario: flat 20% Meterline committed-capacity discount applied strictly to remaining post-optimization spend, not to pre-optimization list expenditure.",
  };
}

export function determineThresholdTier(
  monthlySavingsBeforeMeterlineUsd: number,
): ThresholdTier {
  if (monthlySavingsBeforeMeterlineUsd > 1_000) {
    return "high_savings";
  }
  if (monthlySavingsBeforeMeterlineUsd >= 50) {
    return "standard_savings";
  }
  if (monthlySavingsBeforeMeterlineUsd > 0.01) {
    return "low_savings";
  }
  return "already_efficient";
}
