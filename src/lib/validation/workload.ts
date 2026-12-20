import { z } from "zod";
import { getModelById } from "@/lib/pricing/catalog";
import { ProviderIdSchema } from "@/types/pricing";
import type {
  OptimizationAssumptions,
  QualityRequirement,
  TaskCategory,
  WorkloadInput,
} from "@/types/workload";

export const WORKLOAD_LIMITS = {
  MAX_WORKLOADS: 15,
  MAX_WORKLOAD_NAME_LENGTH: 80,
  MIN_MONTHLY_REQUESTS: 1,
  MAX_MONTHLY_REQUESTS: 1_000_000_000,
  MIN_AVG_INPUT_TOKENS: 1,
  MAX_AVG_INPUT_TOKENS: 1_000_000,
  MIN_AVG_OUTPUT_TOKENS: 0,
  MAX_AVG_OUTPUT_TOKENS: 200_000,
} as const;

export const DEFAULT_OPTIMIZATION_ASSUMPTIONS: OptimizationAssumptions = {
  cacheHitRatePercent: 75,
  requestsPerCacheWrite: 20,
  routingSplitPercent: 25,
  useDeepSeekOffPeak: false,
};

export const TaskCategorySchema = z.enum([
  "chat",
  "classification_extraction",
  "summarization",
  "code_generation",
  "rag_qa",
  "agentic_multistep",
]);

export const QualityRequirementSchema = z.enum([
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
]);

export const TASK_CATEGORY_OPTIONS: ReadonlyArray<{
  value: TaskCategory;
  label: string;
  description: string;
}> = [
  {
    value: "chat",
    label: "Chat",
    description: "Customer support assistants and conversational workflows",
  },
  {
    value: "classification_extraction",
    label: "Classification & Extraction",
    description: "Triage, tagging, routing, and structured JSON extraction",
  },
  {
    value: "summarization",
    label: "Summarization",
    description: "Call transcripts, digests, and long-document summaries",
  },
  {
    value: "code_generation",
    label: "Code Generation",
    description: "IDE assistants, bug fixes, tests, and code refactoring",
  },
  {
    value: "rag_qa",
    label: "RAG & Question Answering",
    description: "Retrieval-augmented answers grounded in workspace docs",
  },
  {
    value: "agentic_multistep",
    label: "Agentic & Multi-Step",
    description: "Tool calling, multi-turn planning, and autonomous workflows",
  },
];

export const QUALITY_REQUIREMENT_OPTIONS: ReadonlyArray<{
  value: QualityRequirement;
  label: string;
  description: string;
}> = [
  {
    value: "must_stay_frontier",
    label: "Must stay frontier",
    description:
      "Tier 1 frontier models only; no aggressive tier downgrades allowed",
  },
  {
    value: "good_enough",
    label: "Good enough is fine",
    description:
      "Allow strong Tier 1 or Tier 2 production models after trace evals",
  },
  {
    value: "cheapest_that_works",
    label: "Cheapest that works",
    description:
      "Include Tier 3 high-throughput budget models if task quality permits",
  },
];

const finiteInt = (min: number, max: number, label: string) =>
  z
    .number({
      error: `${label} must be a valid number`,
    })
    .refine((n) => Number.isFinite(n), `${label} must be finite`)
    .refine((n) => Number.isInteger(n), `${label} must be a whole number`)
    .min(min, `${label} must be at least ${min.toLocaleString("en-US")}`)
    .max(max, `${label} must not exceed ${max.toLocaleString("en-US")}`);

const finitePercent = (label: string) =>
  z
    .number({
      error: `${label} must be a valid percentage`,
    })
    .refine((n) => Number.isFinite(n), `${label} must be finite`)
    .min(0, `${label} must be between 0% and 100%`)
    .max(100, `${label} must be between 0% and 100%`);

export const WorkloadInputSchema = z
  .object({
    id: z.string().trim().min(1, "Workload ID is required").max(120),
    name: z
      .string()
      .trim()
      .min(1, "Workload name is required")
      .max(
        WORKLOAD_LIMITS.MAX_WORKLOAD_NAME_LENGTH,
        `Workload name must be ${WORKLOAD_LIMITS.MAX_WORKLOAD_NAME_LENGTH} characters or fewer`,
      ),
    provider: ProviderIdSchema,
    modelId: z.string().trim().min(1, "Current model is required").max(120),
    monthlyRequests: finiteInt(
      WORKLOAD_LIMITS.MIN_MONTHLY_REQUESTS,
      WORKLOAD_LIMITS.MAX_MONTHLY_REQUESTS,
      "Monthly requests",
    ),
    avgInputTokens: finiteInt(
      WORKLOAD_LIMITS.MIN_AVG_INPUT_TOKENS,
      WORKLOAD_LIMITS.MAX_AVG_INPUT_TOKENS,
      "Average input tokens",
    ),
    avgOutputTokens: finiteInt(
      WORKLOAD_LIMITS.MIN_AVG_OUTPUT_TOKENS,
      WORKLOAD_LIMITS.MAX_AVG_OUTPUT_TOKENS,
      "Average output tokens",
    ),
    taskCategory: TaskCategorySchema,
    qualityRequirement: QualityRequirementSchema,
    repeatedPrefixPercent: finitePercent("Repeated prefix percentage"),
    batchEligiblePercent: finitePercent("Batch-eligible percentage"),
  })
  .superRefine((workload, ctx) => {
    const model = getModelById(workload.modelId);
    if (!model) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["modelId"],
        message: "Selected model was not found in the verified pricing catalog",
      });
      return;
    }

    if (!model.includedInEngine) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["modelId"],
        message: `${model.displayName} is ${model.status.replace("_", " ")} and excluded from verified cost calculations`,
      });
      return;
    }

    if (model.provider !== workload.provider) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["modelId"],
        message: `${model.displayName} belongs to ${model.providerLabel}, not the selected provider`,
      });
      return;
    }

    if (
      model.pricingPer1M.inputUsd === null ||
      model.pricingPer1M.outputUsd === null
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["modelId"],
        message: `${model.displayName} does not have deterministic public token rates`,
      });
      return;
    }

    const combinedTokens = workload.avgInputTokens + workload.avgOutputTokens;
    if (combinedTokens > model.contextWindowTokens) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["avgInputTokens"],
        message: `Input + output tokens (${combinedTokens.toLocaleString("en-US")}) exceed ${model.displayName}'s ${model.contextWindowTokens.toLocaleString("en-US")}-token context window`,
      });
    }
  });

export const OptimizationAssumptionsSchema = z.object({
    cacheHitRatePercent: finitePercent("Effective cache hit rate"),
    requestsPerCacheWrite: z
      .number()
      .refine((n) => Number.isFinite(n) && n >= 1 && n <= 10_000, {
        message: "Requests per cache write must be between 1 and 10,000",
      }),
    routingSplitPercent: z
      .number()
      .refine((n) => Number.isFinite(n) && n >= 0 && n <= 50, {
        message: "Assumed routing split must be between 0% and 50%",
      }),
    useDeepSeekOffPeak: z.boolean(),
  });

export const OptimizerWorkspaceSchema = z.object({
  workloads: z
    .array(WorkloadInputSchema)
    .min(1, "Add at least one workload to calculate savings")
    .max(
      WORKLOAD_LIMITS.MAX_WORKLOADS,
      `Maximum of ${WORKLOAD_LIMITS.MAX_WORKLOADS} workloads supported per analysis`,
    ),
  assumptions: OptimizationAssumptionsSchema,
});

export type OptimizerWorkspaceInput = z.infer<typeof OptimizerWorkspaceSchema>;

export function createWorkloadId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `wl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createDefaultWorkload(
  overrides: Partial<WorkloadInput> = {},
): WorkloadInput {
  return {
    id: createWorkloadId(),
    name: "Primary LLM Workload",
    provider: "openai",
    modelId: "gpt-6.2-sol",
    monthlyRequests: 40_000,
    avgInputTokens: 2_000,
    avgOutputTokens: 500,
    taskCategory: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPercent: 45,
    batchEligiblePercent: 0,
    ...overrides,
  };
}

/**
 * Clearly labelled illustrative multi-workload example aligned with typical
 * production SaaS usage (real-time support assistant + nightly ticket tagging).
 */
export function createExampleWorkloads(): WorkloadInput[] {
  return [
    {
      id: createWorkloadId(),
      name: "Customer Support Chatbot (Example)",
      provider: "openai",
      modelId: "gpt-6.2-sol",
      monthlyRequests: 40_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 500,
      taskCategory: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixPercent: 60,
      batchEligiblePercent: 0,
    },
    {
      id: createWorkloadId(),
      name: "Nightly Ticket Tagging (Example)",
      provider: "anthropic",
      modelId: "claude-sonnet-5-5",
      monthlyRequests: 200_000,
      avgInputTokens: 1_200,
      avgOutputTokens: 120,
      taskCategory: "classification_extraction",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixPercent: 50,
      batchEligiblePercent: 100,
    },
  ];
}
