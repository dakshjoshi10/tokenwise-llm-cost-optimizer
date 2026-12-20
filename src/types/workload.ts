import type { ProviderId } from "@/types/pricing";

export type TaskCategory =
  | "chat"
  | "classification_extraction"
  | "summarization"
  | "code_generation"
  | "rag_qa"
  | "agentic_multistep";

export type QualityRequirement =
  | "must_stay_frontier"
  | "good_enough"
  | "cheapest_that_works";

export interface WorkloadInput {
  id: string;
  name: string;
  provider: ProviderId;
  modelId: string;
  monthlyRequests: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskCategory: TaskCategory;
  qualityRequirement: QualityRequirement;
  repeatedPrefixPercent: number;
  batchEligiblePercent: number;
}

export interface OptimizationAssumptions {
  /**
   * Effective cache hit rate applied to the user's repeated prefix share (0-100).
   * Repeated prefix tokens do not guarantee 100% cache hits because of TTL expiry,
   * cold starts, and multi-worker routing; default is 75%.
   */
  cacheHitRatePercent: number;
  /**
   * Average cache lifetime / requests sharing a single written prefix cycle.
   * Used to amortize explicit cache write surcharges (e.g. Anthropic 5m 1.25x).
   */
  requestsPerCacheWrite: number;
  /**
   * Conservative share of requests assumed easy enough to route to a smaller
   * eligible tier-down model (0-50%) when the workload's target quality allows routing
   * rather than full replacement. Default is 25% when applicable.
   */
  routingSplitPercent: number;
  /**
   * Include DeepSeek off-peak UTC discount? Default false (uses standard peak rates)
   * unless user explicitly enables off-peak batch/scheduled operation.
   */
  useDeepSeekOffPeak: boolean;
}

export type FieldProvenance = "explicit" | "inferred" | "missing" | "defaulted";

export interface ExtractedWorkloadDraft {
  id: string;
  name: string | null;
  provider: ProviderId | null;
  modelId: string | null;
  monthlyRequests: number | null;
  avgInputTokens: number | null;
  avgOutputTokens: number | null;
  taskCategory: TaskCategory | null;
  qualityRequirement: QualityRequirement | null;
  repeatedPrefixPercent: number | null;
  batchEligiblePercent: number | null;
  provenance: {
    name: FieldProvenance;
    provider: FieldProvenance;
    modelId: FieldProvenance;
    monthlyRequests: FieldProvenance;
    avgInputTokens: FieldProvenance;
    avgOutputTokens: FieldProvenance;
    taskCategory: FieldProvenance;
    qualityRequirement: FieldProvenance;
    repeatedPrefixPercent: FieldProvenance;
    batchEligiblePercent: FieldProvenance;
  };
  extractionNotes: string[];
}
