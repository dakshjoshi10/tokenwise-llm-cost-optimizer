import { z } from "zod";
import { getEngineModels, getModelById } from "@/lib/pricing/catalog";
import { ProviderIdSchema } from "@/types/pricing";
import {
  QualityRequirementSchema,
  TaskCategorySchema,
  WORKLOAD_LIMITS,
  createWorkloadId,
} from "@/lib/validation/workload";
import type { ExtractedWorkloadDraft } from "@/types/workload";

export const MAX_INTAKE_DESCRIPTION_CHARS = 3_000;
export const MIN_INTAKE_DESCRIPTION_CHARS = 10;
export const MAX_AI_EXTRACTED_WORKLOADS = 10;

export const AiFieldProvenanceSchema = z.enum([
  "explicit",
  "inferred",
  "missing",
]);

export const IntakeRequestSchema = z
  .object({
    description: z
      .string()
      .trim()
      .min(
        MIN_INTAKE_DESCRIPTION_CHARS,
        `Please enter at least ${MIN_INTAKE_DESCRIPTION_CHARS} characters describing your AI workload.`,
      )
      .max(
        MAX_INTAKE_DESCRIPTION_CHARS,
        `Workload description must be ${MAX_INTAKE_DESCRIPTION_CHARS.toLocaleString("en-US")} characters or fewer.`,
      ),
  })
  .strict();

const NullableInt = (min: number, max: number) =>
  z
    .number()
    .refine((n) => Number.isFinite(n) && Number.isInteger(n) && n >= min && n <= max, {
      message: `Must be a whole number between ${min} and ${max}`,
    })
    .nullable();

const NullablePercent = z
  .number()
  .refine((n) => Number.isFinite(n) && n >= 0 && n <= 100, {
    message: "Percentage must be between 0 and 100",
  })
  .nullable();

const nullIfSentinelString = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess(
    (v) => (v === "missing" || v === "" ? null : v),
    schema.nullable(),
  );

export const RawAiWorkloadSchema = z
  .object({
    name: z
      .string()
      .trim()
      .max(WORKLOAD_LIMITS.MAX_WORKLOAD_NAME_LENGTH)
      .transform((s) => (s.length === 0 || s === "missing" ? null : s))
      .nullable(),
    provider: nullIfSentinelString(ProviderIdSchema),
    modelId: nullIfSentinelString(z.string().trim().min(1).max(120)),
    monthlyRequests: NullableInt(
      WORKLOAD_LIMITS.MIN_MONTHLY_REQUESTS,
      WORKLOAD_LIMITS.MAX_MONTHLY_REQUESTS,
    ),
    avgInputTokens: NullableInt(
      WORKLOAD_LIMITS.MIN_AVG_INPUT_TOKENS,
      WORKLOAD_LIMITS.MAX_AVG_INPUT_TOKENS,
    ),
    avgOutputTokens: NullableInt(
      WORKLOAD_LIMITS.MIN_AVG_OUTPUT_TOKENS,
      WORKLOAD_LIMITS.MAX_AVG_OUTPUT_TOKENS,
    ),
    taskCategory: nullIfSentinelString(TaskCategorySchema),
    qualityRequirement: nullIfSentinelString(QualityRequirementSchema),
    repeatedPrefixPercent: NullablePercent,
    batchEligiblePercent: NullablePercent,
    provenance: z
      .object({
        name: AiFieldProvenanceSchema,
        provider: AiFieldProvenanceSchema,
        modelId: AiFieldProvenanceSchema,
        monthlyRequests: AiFieldProvenanceSchema,
        avgInputTokens: AiFieldProvenanceSchema,
        avgOutputTokens: AiFieldProvenanceSchema,
        taskCategory: AiFieldProvenanceSchema,
        qualityRequirement: AiFieldProvenanceSchema,
        repeatedPrefixPercent: AiFieldProvenanceSchema,
        batchEligiblePercent: AiFieldProvenanceSchema,
      })
      .strict(),
    extractionNotes: z
      .array(z.string().trim().min(1).max(400))
      .max(5)
      .default([]),
  })
  .strict();

export const RawAiIntakeResponseSchema = z
  .object({
    workloads: z
      .array(RawAiWorkloadSchema)
      .min(1, "Model returned zero extractable workloads")
      .max(
        MAX_AI_EXTRACTED_WORKLOADS,
        `Exceeded maximum of ${MAX_AI_EXTRACTED_WORKLOADS} extracted workloads`,
      ),
    overallNotes: z
      .array(z.string().trim().min(1).max(400))
      .max(5)
      .default([]),
  })
  .strict();

export type RawAiIntakeResponse = z.infer<typeof RawAiIntakeResponseSchema>;

/**
 * JSON Schema passed directly to Groq Structured Outputs (`strict: true`).
 * Every object explicitly requires all keys and sets `additionalProperties: false`.
 */
export const GROQ_INTAKE_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["workloads", "overallNotes"],
  properties: {
    workloads: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "name",
          "provider",
          "modelId",
          "monthlyRequests",
          "avgInputTokens",
          "avgOutputTokens",
          "taskCategory",
          "qualityRequirement",
          "repeatedPrefixPercent",
          "batchEligiblePercent",
          "provenance",
          "extractionNotes",
        ],
        properties: {
          name: { type: ["string", "null"] },
          provider: {
            type: ["string", "null"],
            enum: [
              "openai",
              "anthropic",
              "google",
              "mistral",
              "deepseek",
              "groq",
              "together",
              null,
            ],
          },
          modelId: {
            type: ["string", "null"],
            enum: [...getEngineModels().map((m) => m.id), null],
          },
          monthlyRequests: { type: ["integer", "null"] },
          avgInputTokens: { type: ["integer", "null"] },
          avgOutputTokens: { type: ["integer", "null"] },
          taskCategory: {
            type: ["string", "null"],
            enum: [
              "chat",
              "classification_extraction",
              "summarization",
              "code_generation",
              "rag_qa",
              "agentic_multistep",
              null,
            ],
          },
          qualityRequirement: {
            type: ["string", "null"],
            enum: [
              "must_stay_frontier",
              "good_enough",
              "cheapest_that_works",
              null,
            ],
          },
          repeatedPrefixPercent: { type: ["number", "null"] },
          batchEligiblePercent: { type: ["number", "null"] },
          provenance: {
            type: "object",
            additionalProperties: false,
            required: [
              "name",
              "provider",
              "modelId",
              "monthlyRequests",
              "avgInputTokens",
              "avgOutputTokens",
              "taskCategory",
              "qualityRequirement",
              "repeatedPrefixPercent",
              "batchEligiblePercent",
            ],
            properties: {
              name: { type: "string", enum: ["explicit", "inferred", "missing"] },
              provider: { type: "string", enum: ["explicit", "inferred", "missing"] },
              modelId: { type: "string", enum: ["explicit", "inferred", "missing"] },
              monthlyRequests: { type: "string", enum: ["explicit", "inferred", "missing"] },
              avgInputTokens: { type: "string", enum: ["explicit", "inferred", "missing"] },
              avgOutputTokens: { type: "string", enum: ["explicit", "inferred", "missing"] },
              taskCategory: { type: "string", enum: ["explicit", "inferred", "missing"] },
              qualityRequirement: { type: "string", enum: ["explicit", "inferred", "missing"] },
              repeatedPrefixPercent: { type: "string", enum: ["explicit", "inferred", "missing"] },
              batchEligiblePercent: { type: "string", enum: ["explicit", "inferred", "missing"] },
            },
          },
          extractionNotes: {
            type: "array",
            items: { type: "string" },
          },
        },
      },
    },
    overallNotes: {
      type: "array",
      items: { type: "string" },
    },
  },
} as const;

export function normalizeExtractedWorkloads(
  parsed: RawAiIntakeResponse,
): ExtractedWorkloadDraft[] {
  return parsed.workloads.map((item) => {
    const notes = [...item.extractionNotes];
    const provenance = { ...item.provenance };
    let provider = item.provider;
    let modelId = item.modelId;

    if (modelId !== null) {
      const model = getModelById(modelId);
      if (!model || !model.includedInEngine) {
        notes.push(
          `Extracted model "${modelId}" is not in the verified engine catalog; cleared for manual selection.`,
        );
        modelId = null;
        provenance.modelId = "missing";
      } else if (provider === null) {
        provider = model.provider;
        if (provenance.provider === "missing") {
          provenance.provider = "inferred";
        }
      } else if (model.provider !== provider) {
        notes.push(
          `Extracted model "${modelId}" belongs to ${model.providerLabel}, not "${provider}"; cleared for review.`,
        );
        modelId = null;
        provenance.modelId = "missing";
      }
    }

    // Ensure provenance matches null vs non-null reality
    const syncProv = <T>(
      val: T | null,
      current: "explicit" | "inferred" | "missing",
    ) => (val === null ? "missing" : current === "missing" ? "inferred" : current);

    return {
      id: createWorkloadId(),
      name: item.name,
      provider,
      modelId,
      monthlyRequests: item.monthlyRequests,
      avgInputTokens: item.avgInputTokens,
      avgOutputTokens: item.avgOutputTokens,
      taskCategory: item.taskCategory,
      qualityRequirement: item.qualityRequirement,
      repeatedPrefixPercent: item.repeatedPrefixPercent,
      batchEligiblePercent: item.batchEligiblePercent,
      provenance: {
        name: syncProv(item.name, provenance.name),
        provider: syncProv(provider, provenance.provider),
        modelId: syncProv(modelId, provenance.modelId),
        monthlyRequests: syncProv(item.monthlyRequests, provenance.monthlyRequests),
        avgInputTokens: syncProv(item.avgInputTokens, provenance.avgInputTokens),
        avgOutputTokens: syncProv(item.avgOutputTokens, provenance.avgOutputTokens),
        taskCategory: syncProv(item.taskCategory, provenance.taskCategory),
        qualityRequirement: syncProv(
          item.qualityRequirement,
          provenance.qualityRequirement,
        ),
        repeatedPrefixPercent: syncProv(
          item.repeatedPrefixPercent,
          provenance.repeatedPrefixPercent,
        ),
        batchEligiblePercent: syncProv(
          item.batchEligiblePercent,
          provenance.batchEligiblePercent,
        ),
      },
      extractionNotes: notes.slice(0, 5),
    };
  });
}
