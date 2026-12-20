import { z } from "zod";
import {
  DEFAULT_OPTIMIZATION_ASSUMPTIONS,
  OptimizationAssumptionsSchema,
  WORKLOAD_LIMITS,
  createDefaultWorkload,
} from "@/lib/validation/workload";
import { getModelById } from "@/lib/pricing/catalog";
import type { OptimizationAssumptions, WorkloadInput } from "@/types/workload";

export const WORKLOAD_STORAGE_KEY = "tokenwise.workloads.state";
export const WORKLOAD_STORAGE_VERSION = 1 as const;

export interface PersistedWorkloadState {
  version: typeof WORKLOAD_STORAGE_VERSION;
  updatedAt: string;
  workloads: WorkloadInput[];
  assumptions: OptimizationAssumptions;
}

const LooseStoredWorkloadSchema = z.object({
  id: z.string().min(1).max(120),
  name: z.string().max(WORKLOAD_LIMITS.MAX_WORKLOAD_NAME_LENGTH),
  provider: z.enum([
    "openai",
    "anthropic",
    "google",
    "mistral",
    "deepseek",
    "groq",
    "together",
  ]),
  modelId: z.string().max(120),
  monthlyRequests: z.number().finite().min(0).max(WORKLOAD_LIMITS.MAX_MONTHLY_REQUESTS),
  avgInputTokens: z.number().finite().min(0).max(WORKLOAD_LIMITS.MAX_AVG_INPUT_TOKENS),
  avgOutputTokens: z.number().finite().min(0).max(WORKLOAD_LIMITS.MAX_AVG_OUTPUT_TOKENS),
  taskCategory: z.enum([
    "chat",
    "classification_extraction",
    "summarization",
    "code_generation",
    "rag_qa",
    "agentic_multistep",
  ]),
  qualityRequirement: z.enum([
    "must_stay_frontier",
    "good_enough",
    "cheapest_that_works",
  ]),
  repeatedPrefixPercent: z.number().finite().min(0).max(100),
  batchEligiblePercent: z.number().finite().min(0).max(100),
});

const StoredPayloadSchema = z.object({
  version: z.literal(WORKLOAD_STORAGE_VERSION),
  updatedAt: z.string().optional(),
  workloads: z
    .array(LooseStoredWorkloadSchema)
    .max(WORKLOAD_LIMITS.MAX_WORKLOADS),
  assumptions: OptimizationAssumptionsSchema.optional(),
});

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function sanitizeStoredWorkload(raw: z.infer<typeof LooseStoredWorkloadSchema>): WorkloadInput {
  const catalogModel = getModelById(raw.modelId);
  const validModel =
    catalogModel && catalogModel.includedInEngine && catalogModel.provider === raw.provider;

  return {
    ...raw,
    modelId: validModel ? raw.modelId : "",
  };
}

export function loadWorkloadState(): {
  workloads: WorkloadInput[];
  assumptions: OptimizationAssumptions;
  migratedOrRecovered: boolean;
} {
  if (!canUseStorage()) {
    return {
      workloads: [createDefaultWorkload()],
      assumptions: { ...DEFAULT_OPTIMIZATION_ASSUMPTIONS },
      migratedOrRecovered: false,
    };
  }

  try {
    const raw = window.localStorage.getItem(WORKLOAD_STORAGE_KEY);
    if (!raw) {
      return {
        workloads: [createDefaultWorkload()],
        assumptions: { ...DEFAULT_OPTIMIZATION_ASSUMPTIONS },
        migratedOrRecovered: false,
      };
    }

    const parsedJson: unknown = JSON.parse(raw);
    const parsed = StoredPayloadSchema.safeParse(parsedJson);
    if (!parsed.success) {
      window.localStorage.removeItem(WORKLOAD_STORAGE_KEY);
      return {
        workloads: [createDefaultWorkload()],
        assumptions: { ...DEFAULT_OPTIMIZATION_ASSUMPTIONS },
        migratedOrRecovered: true,
      };
    }

    const sanitizedWorkloads = parsed.data.workloads.map(sanitizeStoredWorkload);
    return {
      workloads:
        sanitizedWorkloads.length > 0
          ? sanitizedWorkloads
          : [createDefaultWorkload()],
      assumptions: parsed.data.assumptions ?? { ...DEFAULT_OPTIMIZATION_ASSUMPTIONS },
      migratedOrRecovered: false,
    };
  } catch {
    try {
      window.localStorage.removeItem(WORKLOAD_STORAGE_KEY);
    } catch {
      // Ignore storage quota/security errors during cleanup
    }
    return {
      workloads: [createDefaultWorkload()],
      assumptions: { ...DEFAULT_OPTIMIZATION_ASSUMPTIONS },
      migratedOrRecovered: true,
    };
  }
}

export function saveWorkloadState(
  workloads: WorkloadInput[],
  assumptions: OptimizationAssumptions,
): void {
  if (!canUseStorage()) return;

  try {
    const payload: PersistedWorkloadState = {
      version: WORKLOAD_STORAGE_VERSION,
      updatedAt: new Date().toISOString(),
      workloads: workloads.slice(0, WORKLOAD_LIMITS.MAX_WORKLOADS),
      assumptions,
    };
    window.localStorage.setItem(WORKLOAD_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Best-effort client persistence; form keeps working even if storage is full or disabled
  }
}

export function clearWorkloadState(): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.removeItem(WORKLOAD_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}
