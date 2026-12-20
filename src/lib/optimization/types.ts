import type { ModelPricingEntry, ProviderId } from "@/types/pricing";
import type {
  OptimizationAssumptions,
  WorkloadInput,
} from "@/types/workload";
import type {
  QualityTierLevel,
  TierEvidenceType,
} from "@/lib/optimization/model-tiers";

export interface EffectiveTokenRates {
  inputUsd: number;
  outputUsd: number;
  cachedInputReadUsd: number | null;
  cacheWriteShortUsd: number | null;
  batchInputUsd: number | null;
  batchOutputUsd: number | null;
  longContextApplied: boolean;
  longContextNote: string | null;
  deepSeekOffPeakApplied: boolean;
}

export interface AlternativeModelOption {
  modelId: string;
  displayName: string;
  provider: ProviderId;
  providerLabel: string;
  tierForTask: QualityTierLevel;
  evidenceType: TierEvidenceType;
  aaIntelligenceIndex: number | null;
  estimatedMonthlyUsd: number;
  estimatedMonthlySavingsUsd: number;
  estimatedSavingsPercent: number;
  tradeoffNote: string;
  limitations: string;
  officialPricingUrl: string;
}

export interface LeverAttribution {
  downgradeSavingsUsd: number;
  cachingSavingsUsd: number;
  batchSavingsUsd: number;
  routingSavingsUsd: number;
}

export interface RoutingRecommendation {
  applied: boolean;
  targetModelId: string | null;
  targetDisplayName: string | null;
  targetProviderLabel: string | null;
  routedRequestSharePercent: number;
  reason: string;
}

export type ThresholdTier =
  | "high_savings"
  | "standard_savings"
  | "low_savings"
  | "already_efficient";

export interface WorkloadOptimizationResult {
  workload: WorkloadInput;
  currentModel: {
    id: string;
    displayName: string;
    provider: ProviderId;
    providerLabel: string;
    tierForTask: QualityTierLevel;
    officialPricingUrl: string;
    limitations: string;
  };
  recommendedModel: {
    id: string;
    displayName: string;
    provider: ProviderId;
    providerLabel: string;
    tierForTask: QualityTierLevel;
    evidenceType: TierEvidenceType;
    aaIntelligenceIndex: number | null;
    changedFromCurrent: boolean;
    officialPricingUrl: string;
    limitations: string;
  };
  baselineInputCostUsd: number;
  baselineOutputCostUsd: number;
  baselineMonthlyUsd: number;
  costAfterDowngradeUsd: number;
  costAfterCachingUsd: number;
  costAfterBatchUsd: number;
  optimizedMonthlyUsd: number;
  monthlySavingsUsd: number;
  annualSavingsUsd: number;
  savingsPercent: number;
  meterlineMonthlyDiscountUsd: number;
  spendWithMeterlineUsd: number;
  monthlySavingsWithMeterlineUsd: number;
  annualSavingsWithMeterlineUsd: number;
  levers: LeverAttribution;
  routing: RoutingRecommendation;
  topAlternatives: AlternativeModelOption[];
  recommendationSummary: string;
  qualityConsiderations: string[];
  assumptionsUsed: string[];
  unsupportedMechanisms: string[];
  warnings: string[];
  pricingSources: string[];
}

export interface OptimizationReport {
  catalogVerifiedDate: string;
  generatedAt: string;
  assumptions: OptimizationAssumptions;
  leverOrder: string[];
  baselineMonthlyUsd: number;
  optimizedMonthlyUsd: number;
  monthlySavingsUsd: number;
  annualSavingsUsd: number;
  savingsPercent: number;
  meterlineScenario: {
    isAssumedCommercialScenario: true;
    discountRate: 0.2;
    meterlineMonthlyDiscountUsd: number;
    spendWithMeterlineUsd: number;
    monthlySavingsWithMeterlineUsd: number;
    annualSavingsWithMeterlineUsd: number;
    savingsPercentWithMeterline: number;
    disclaimer: string;
  };
  levers: LeverAttribution;
  thresholdTier: ThresholdTier;
  workloadResults: WorkloadOptimizationResult[];
  pricingSources: Array<{
    providerLabel: string;
    modelDisplayName: string;
    modelId: string;
    officialPricingUrl: string;
    checkedAt: string;
  }>;
  notes: string[];
}

export interface CandidateEvaluation {
  model: ModelPricingEntry;
  effectiveRates: EffectiveTokenRates;
  baseMonthlyUsd: number;
  costAfterCachingUsd: number;
  costAfterBatchUsd: number;
  netMonthlyUsd: number;
  cachingApplied: boolean;
  cachingSavingsUsd: number;
  batchSavingsUsd: number;
  cachingWarning: string | null;
  batchWarning: string | null;
  unsupportedMechanisms: string[];
}
