import type { WorkloadInput } from "@/types/workload";

export interface LandingScenarioPreset {
  id: "support_bot" | "nightly_classification" | "doc_extraction" | "rag_assistant";
  label: string;
  shortTitle: string;
  summary: string;
  workload: WorkloadInput;
}

export const LANDING_SCENARIO_PRESETS: readonly LandingScenarioPreset[] = [
  {
    id: "support_bot",
    label: "Support Chatbot",
    shortTitle: "Customer support chatbot",
    summary:
      "40k multi-turn support chats/month on GPT-6.3 Astra with a 2,200-token shared prompt & FAQ prefix.",
    workload: {
      id: "preset-support-bot",
      name: "Customer Support Chatbot (Example)",
      provider: "openai",
      modelId: "gpt-6.3-astra",
      monthlyRequests: 40_000,
      avgInputTokens: 2_200,
      avgOutputTokens: 420,
      taskCategory: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixPercent: 55,
      batchEligiblePercent: 0,
    },
  },
  {
    id: "nightly_classification",
    label: "Ticket Tagging",
    shortTitle: "Nightly classification workload",
    summary:
      "200k nightly batch ticket-tagging jobs on Claude Sonnet 5.5 where async queues handle 100% of volume.",
    workload: {
      id: "preset-nightly-classification",
      name: "Nightly Ticket Tagging (Example)",
      provider: "anthropic",
      modelId: "claude-sonnet-5-5",
      monthlyRequests: 200_000,
      avgInputTokens: 650,
      avgOutputTokens: 60,
      taskCategory: "classification_extraction",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixPercent: 30,
      batchEligiblePercent: 100,
    },
  },
  {
    id: "doc_extraction",
    label: "Doc Extraction",
    shortTitle: "Document extraction pipeline",
    summary:
      "75k structured invoice & contract extractions/month on Gemini 4 Carbon with a 4,500-token schema prefix.",
    workload: {
      id: "preset-doc-extraction",
      name: "Document Extraction Pipeline (Example)",
      provider: "google",
      modelId: "gemini-4-carbon",
      monthlyRequests: 75_000,
      avgInputTokens: 5_000,
      avgOutputTokens: 320,
      taskCategory: "classification_extraction",
      qualityRequirement: "good_enough",
      repeatedPrefixPercent: 60,
      batchEligiblePercent: 50,
    },
  },
  {
    id: "rag_assistant",
    label: "RAG Assistant",
    shortTitle: "RAG knowledge assistant",
    summary:
      "90k internal docs Q&A queries/month on GPT-6.2 Sol combining repeated system instructions and retrieved snippets.",
    workload: {
      id: "preset-rag-assistant",
      name: "RAG Knowledge Assistant (Example)",
      provider: "openai",
      modelId: "gpt-6.2-sol",
      monthlyRequests: 90_000,
      avgInputTokens: 3_200,
      avgOutputTokens: 350,
      taskCategory: "rag_qa",
      qualityRequirement: "good_enough",
      repeatedPrefixPercent: 45,
      batchEligiblePercent: 10,
    },
  },
] as const;

export function getScenarioPresetById(
  id: string | null | undefined,
): LandingScenarioPreset | undefined {
  if (!id) return undefined;
  return LANDING_SCENARIO_PRESETS.find((item) => item.id === id);
}
