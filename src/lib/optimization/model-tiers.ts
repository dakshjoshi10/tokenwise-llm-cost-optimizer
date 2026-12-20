import type { TaskCategory, QualityRequirement } from "@/types/workload";

export type QualityTierLevel =
  | "tier1_frontier"
  | "tier2_strong"
  | "tier3_budget"
  | "excluded";

export type TierEvidenceType = "benchmark" | "docs_judgment" | "excluded";

export interface ModelBenchmarkProfile {
  modelId: string;
  /** Artificial Analysis Intelligence Index v5 score retrieved 2026-12-18 (null = unscored '--') */
  aaIntelligenceIndex: number | null;
  evidenceType: TierEvidenceType;
  evidenceNote: string;
}

export const MODEL_BENCHMARK_PROFILES: Record<string, ModelBenchmarkProfile> = {
  "claude-fable-5-2": {
    modelId: "claude-fable-5-2",
    aaIntelligenceIndex: 65,
    evidenceType: "benchmark",
    evidenceNote: "AA Intelligence Index v5: 65 (#1 of 142 ranked models, 2026-12-18)",
  },
  "gpt-6.3-astra": {
    modelId: "gpt-6.3-astra",
    aaIntelligenceIndex: 64,
    evidenceType: "benchmark",
    evidenceNote: "AA Intelligence Index v5: 64 (2026-12-18)",
  },
  "gemini-4-neon": {
    modelId: "gemini-4-neon",
    aaIntelligenceIndex: 62,
    evidenceType: "benchmark",
    evidenceNote: "AA Intelligence Index v5: 62 (Xhigh, 2026-12-18)",
  },
  "gemini-4-carbon": {
    modelId: "gemini-4-carbon",
    aaIntelligenceIndex: 60,
    evidenceType: "benchmark",
    evidenceNote: "AA Intelligence Index v5: 60 (High, 2026-12-18)",
  },
  "claude-opus-5-5": {
    modelId: "claude-opus-5-5",
    aaIntelligenceIndex: 59,
    evidenceType: "benchmark",
    evidenceNote: "AA Intelligence Index v5: 59; Anthropic primary agentic coding model",
  },
  "gpt-6.2-sol": {
    modelId: "gpt-6.2-sol",
    aaIntelligenceIndex: 57,
    evidenceType: "benchmark",
    evidenceNote: "AA Intelligence Index v5: 57 (2026-12-18)",
  },
  "claude-sonnet-5-5": {
    modelId: "claude-sonnet-5-5",
    aaIntelligenceIndex: 55,
    evidenceType: "benchmark",
    evidenceNote: "AA Intelligence Index v5: 55 (2026-12-18)",
  },
  "gemini-4-hydrogen": {
    modelId: "gemini-4-hydrogen",
    aaIntelligenceIndex: 54,
    evidenceType: "benchmark",
    evidenceNote: "AA Intelligence Index v5: 54 (Xhigh, 2026-12-18)",
  },
  "gpt-6.1-terra": {
    modelId: "gpt-6.1-terra",
    aaIntelligenceIndex: 51,
    evidenceType: "benchmark",
    evidenceNote: "AA Intelligence Index v5: 51 (2026-12-18)",
  },
  "moonshotai/Kimi-K3.1-Pro": {
    modelId: "moonshotai/Kimi-K3.1-Pro",
    aaIntelligenceIndex: 47,
    evidenceType: "benchmark",
    evidenceNote: "AA Intelligence Index v5: 47 (#1 open-weight model ranked, 2026-12-18)",
  },
  "deepseek-flash": {
    modelId: "deepseek-flash",
    aaIntelligenceIndex: 41,
    evidenceType: "benchmark",
    evidenceNote: "AA Intelligence Index v5: 41 (DeepSeek-V4.1-Flash-1214, 2026-12-18)",
  },
  "claude-haiku-5-5": {
    modelId: "claude-haiku-5-5",
    aaIntelligenceIndex: 37,
    evidenceType: "benchmark",
    evidenceNote:
      "AA Intelligence Index v5: 37; positioned by Anthropic for classification, extraction, and routing",
  },
  "gpt-6-luna": {
    modelId: "gpt-6-luna",
    aaIntelligenceIndex: 28,
    evidenceType: "benchmark",
    evidenceNote: "AA Intelligence Index v5: 28 (2026-12-18)",
  },
  "zai-org/GLM-5.3-Flash": {
    modelId: "zai-org/GLM-5.3-Flash",
    aaIntelligenceIndex: 28,
    evidenceType: "benchmark",
    evidenceNote: "AA Intelligence Index v5: 28 (2026-12-18)",
  },
  "mistral-large-4-0": {
    modelId: "mistral-large-4-0",
    aaIntelligenceIndex: 26,
    evidenceType: "benchmark",
    evidenceNote: "AA Intelligence Index v5: 26 (2026-12-18)",
  },
  "deepseek-v4-pro": {
    modelId: "deepseek-v4-pro",
    aaIntelligenceIndex: 23,
    evidenceType: "benchmark",
    evidenceNote:
      "AA Intelligence Index v5: 23 (older 0813 checkpoint; scores below newer deepseek-flash)",
  },
  "gemini-3.5-flash-lite": {
    modelId: "gemini-3.5-flash-lite",
    aaIntelligenceIndex: 12,
    evidenceType: "benchmark",
    evidenceNote: "AA Intelligence Index v5: 12 (2026-12-18)",
  },
  "meta-models/Muse-Glimmer-30B": {
    modelId: "meta-models/Muse-Glimmer-30B",
    aaIntelligenceIndex: 6,
    evidenceType: "docs_judgment",
    evidenceNote:
      "AA Intelligence Index v5: 6 (provisional Tier 3 for structured classification only)",
  },
  "mistral-small-4-0-26-03": {
    modelId: "mistral-small-4-0-26-03",
    aaIntelligenceIndex: 4,
    evidenceType: "docs_judgment",
    evidenceNote:
      "AA Intelligence Index v5: 4 (reasoning slice low; provisional Tier 3 via Mistral capability docs)",
  },
  "openai/gpt-oss-120b": {
    modelId: "openai/gpt-oss-120b",
    aaIntelligenceIndex: 4,
    evidenceType: "docs_judgment",
    evidenceNote:
      "AA Intelligence Index v5: 4 (provisional Tier 3 via Groq production docs)",
  },
  "gemini-3.8-flash": {
    modelId: "gemini-3.8-flash",
    aaIntelligenceIndex: null,
    evidenceType: "docs_judgment",
    evidenceNote:
      "Unscored on AA Intelligence Index v5 (2026-12-18); provisional Tier 3 placement via Google AI Studio docs",
  },
  "ministral-3-3b-25-12": {
    modelId: "ministral-3-3b-25-12",
    aaIntelligenceIndex: null,
    evidenceType: "docs_judgment",
    evidenceNote:
      "Unscored on AA Intelligence Index v5 (2026-12-18); provisional Tier 3 placement via Mistral edge docs",
  },
  "openai/gpt-oss-20b": {
    modelId: "openai/gpt-oss-20b",
    aaIntelligenceIndex: null,
    evidenceType: "docs_judgment",
    evidenceNote:
      "Unscored on AA Intelligence Index v5 (2026-12-18); provisional Tier 3 placement via Groq production docs",
  },
};

/**
 * Exact task-specific tier placement matrix matching MODEL_TIERS.md Section 3.
 */
export const TASK_MODEL_TIERS: Record<
  TaskCategory,
  Record<string, QualityTierLevel>
> = {
  chat: {
    "claude-fable-5-2": "tier1_frontier",
    "gpt-6.3-astra": "tier1_frontier",
    "gemini-4-neon": "tier1_frontier",
    "gemini-4-carbon": "tier1_frontier",
    "claude-opus-5-5": "tier1_frontier",
    "gpt-6.2-sol": "tier2_strong",
    "claude-sonnet-5-5": "tier2_strong",
    "gemini-4-hydrogen": "tier2_strong",
    "gpt-6.1-terra": "tier2_strong",
    "moonshotai/Kimi-K3.1-Pro": "tier2_strong",
    "deepseek-flash": "tier2_strong",
    "claude-haiku-5-5": "tier2_strong",
    "gpt-6-luna": "tier3_budget",
    "zai-org/GLM-5.3-Flash": "tier3_budget",
    "mistral-large-4-0": "tier3_budget",
    "deepseek-v4-pro": "tier3_budget",
    "gemini-3.5-flash-lite": "tier3_budget",
    "gemini-3.8-flash": "tier3_budget",
    "mistral-small-4-0-26-03": "tier3_budget",
    "ministral-3-3b-25-12": "tier3_budget",
    "openai/gpt-oss-120b": "tier3_budget",
    "openai/gpt-oss-20b": "tier3_budget",
    "meta-models/Muse-Glimmer-30B": "excluded",
  },
  classification_extraction: {
    "claude-fable-5-2": "tier1_frontier",
    "gpt-6.3-astra": "tier1_frontier",
    "gemini-4-neon": "tier1_frontier",
    "gemini-4-carbon": "tier1_frontier",
    "claude-opus-5-5": "tier1_frontier",
    "gpt-6.2-sol": "tier2_strong",
    "claude-sonnet-5-5": "tier2_strong",
    "gemini-4-hydrogen": "tier2_strong",
    "gpt-6.1-terra": "tier2_strong",
    "deepseek-flash": "tier2_strong",
    "claude-haiku-5-5": "tier2_strong",
    "gpt-6-luna": "tier3_budget",
    "zai-org/GLM-5.3-Flash": "tier3_budget",
    "gemini-3.5-flash-lite": "tier3_budget",
    "meta-models/Muse-Glimmer-30B": "tier3_budget",
    "mistral-small-4-0-26-03": "tier3_budget",
    "ministral-3-3b-25-12": "tier3_budget",
    "openai/gpt-oss-120b": "tier3_budget",
    "openai/gpt-oss-20b": "tier3_budget",
    "moonshotai/Kimi-K3.1-Pro": "tier2_strong",
    "mistral-large-4-0": "tier3_budget",
    "deepseek-v4-pro": "tier3_budget",
    "gemini-3.8-flash": "tier3_budget",
  },
  summarization: {
    "claude-fable-5-2": "tier1_frontier",
    "gpt-6.3-astra": "tier1_frontier",
    "gemini-4-neon": "tier1_frontier",
    "gemini-4-carbon": "tier1_frontier",
    "claude-opus-5-5": "tier1_frontier",
    "gpt-6.2-sol": "tier2_strong",
    "claude-sonnet-5-5": "tier2_strong",
    "gemini-4-hydrogen": "tier2_strong",
    "gpt-6.1-terra": "tier2_strong",
    "moonshotai/Kimi-K3.1-Pro": "tier2_strong",
    "deepseek-flash": "tier2_strong",
    "claude-haiku-5-5": "tier2_strong",
    "gpt-6-luna": "tier3_budget",
    "zai-org/GLM-5.3-Flash": "tier3_budget",
    "mistral-large-4-0": "tier3_budget",
    "gemini-3.5-flash-lite": "tier3_budget",
    "gemini-3.8-flash": "tier3_budget",
    "mistral-small-4-0-26-03": "tier3_budget",
    "deepseek-v4-pro": "excluded",
    "meta-models/Muse-Glimmer-30B": "excluded",
    "ministral-3-3b-25-12": "excluded",
    "openai/gpt-oss-120b": "excluded",
    "openai/gpt-oss-20b": "excluded",
  },
  code_generation: {
    "claude-fable-5-2": "tier1_frontier",
    "gpt-6.3-astra": "tier1_frontier",
    "gemini-4-neon": "tier1_frontier",
    "gemini-4-carbon": "tier1_frontier",
    "claude-opus-5-5": "tier1_frontier",
    "gpt-6.2-sol": "tier2_strong",
    "claude-sonnet-5-5": "tier2_strong",
    "gemini-4-hydrogen": "tier2_strong",
    "gpt-6.1-terra": "tier2_strong",
    "moonshotai/Kimi-K3.1-Pro": "tier2_strong",
    "deepseek-flash": "tier2_strong",
    "claude-haiku-5-5": "tier3_budget",
    "gpt-6-luna": "tier3_budget",
    "zai-org/GLM-5.3-Flash": "tier3_budget",
    "mistral-large-4-0": "tier3_budget",
    "gemini-3.8-flash": "tier3_budget",
    "deepseek-v4-pro": "excluded",
    "gemini-3.5-flash-lite": "excluded",
    "meta-models/Muse-Glimmer-30B": "excluded",
    "mistral-small-4-0-26-03": "excluded",
    "ministral-3-3b-25-12": "excluded",
    "openai/gpt-oss-120b": "excluded",
    "openai/gpt-oss-20b": "excluded",
  },
  rag_qa: {
    "claude-fable-5-2": "tier1_frontier",
    "gpt-6.3-astra": "tier1_frontier",
    "gemini-4-neon": "tier1_frontier",
    "gemini-4-carbon": "tier1_frontier",
    "claude-opus-5-5": "tier1_frontier",
    "gpt-6.2-sol": "tier2_strong",
    "claude-sonnet-5-5": "tier2_strong",
    "gemini-4-hydrogen": "tier2_strong",
    "gpt-6.1-terra": "tier2_strong",
    "moonshotai/Kimi-K3.1-Pro": "tier2_strong",
    "deepseek-flash": "tier2_strong",
    "claude-haiku-5-5": "tier2_strong",
    "gpt-6-luna": "tier3_budget",
    "zai-org/GLM-5.3-Flash": "tier3_budget",
    "mistral-large-4-0": "tier3_budget",
    "gemini-3.5-flash-lite": "tier3_budget",
    "gemini-3.8-flash": "tier3_budget",
    "mistral-small-4-0-26-03": "tier3_budget",
    "deepseek-v4-pro": "excluded",
    "meta-models/Muse-Glimmer-30B": "excluded",
    "ministral-3-3b-25-12": "excluded",
    "openai/gpt-oss-120b": "excluded",
    "openai/gpt-oss-20b": "excluded",
  },
  agentic_multistep: {
    "claude-fable-5-2": "tier1_frontier",
    "gpt-6.3-astra": "tier1_frontier",
    "gemini-4-neon": "tier1_frontier",
    "gemini-4-carbon": "tier1_frontier",
    "claude-opus-5-5": "tier1_frontier",
    "gpt-6.2-sol": "tier2_strong",
    "claude-sonnet-5-5": "tier2_strong",
    "gemini-4-hydrogen": "tier2_strong",
    "gpt-6.1-terra": "tier2_strong",
    "moonshotai/Kimi-K3.1-Pro": "tier2_strong",
    "deepseek-flash": "tier2_strong",
    "claude-haiku-5-5": "tier3_budget",
    "zai-org/GLM-5.3-Flash": "tier3_budget",
    "mistral-large-4-0": "tier3_budget",
    "gpt-6-luna": "excluded",
    "deepseek-v4-pro": "excluded",
    "gemini-3.5-flash-lite": "excluded",
    "gemini-3.8-flash": "excluded",
    "meta-models/Muse-Glimmer-30B": "excluded",
    "mistral-small-4-0-26-03": "excluded",
    "ministral-3-3b-25-12": "excluded",
    "openai/gpt-oss-120b": "excluded",
    "openai/gpt-oss-20b": "excluded",
  },
};

export function getModelTaskTier(
  taskCategory: TaskCategory,
  modelId: string,
): QualityTierLevel {
  return TASK_MODEL_TIERS[taskCategory][modelId] ?? "excluded";
}

export function isTierAllowedForQuality(
  qualityRequirement: QualityRequirement,
  tier: QualityTierLevel,
): boolean {
  if (tier === "excluded") return false;
  if (qualityRequirement === "must_stay_frontier") {
    return tier === "tier1_frontier";
  }
  if (qualityRequirement === "good_enough") {
    return tier === "tier1_frontier" || tier === "tier2_strong";
  }
  return (
    tier === "tier1_frontier" ||
    tier === "tier2_strong" ||
    tier === "tier3_budget"
  );
}

export function getQualityTierLabel(tier: QualityTierLevel): string {
  switch (tier) {
    case "tier1_frontier":
      return "Tier 1 (Frontier)";
    case "tier2_strong":
      return "Tier 2 (Strong Production)";
    case "tier3_budget":
      return "Tier 3 (Budget / High-Throughput)";
    case "excluded":
      return "Excluded for this task";
  }
}
