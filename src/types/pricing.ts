import { z } from "zod";

export const ProviderIdSchema = z.enum([
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
  "together",
]);

export type ProviderId = z.infer<typeof ProviderIdSchema>;

export const ModelTierRoleSchema = z.enum(["flagship", "mid", "smallest"]);
export type ModelTierRole = z.infer<typeof ModelTierRoleSchema>;

export const VerificationStatusSchema = z.enum([
  "verified",
  "conditional",
  "unverified",
  "enterprise_custom",
  "deprecated",
]);
export type VerificationStatus = z.infer<typeof VerificationStatusSchema>;

export const PricingRatesSchema = z.object({
  inputUsd: z.number().nonnegative().nullable(),
  outputUsd: z.number().nonnegative().nullable(),
  cachedInputReadUsd: z.number().nonnegative().nullable(),
  /** Short TTL cache write rate (e.g., Anthropic 5m write 1.25x, OpenAI Responses 30m write 1.25x). */
  cacheWriteShortUsd: z.number().nonnegative().nullable(),
  /** Extended TTL cache write rate (e.g., Anthropic 1h write 2.0x, OpenAI Responses 12h write 2.5x). */
  cacheWriteLongUsd: z.number().nonnegative().nullable(),
  batchInputUsd: z.number().nonnegative().nullable(),
  batchOutputUsd: z.number().nonnegative().nullable(),
});

export const CachingPolicySchema = z.object({
  supported: z.boolean(),
  mode: z.enum(["automatic", "explicit_or_implicit", "ttl_markers", "unsupported"]),
  minPrefixTokens: z.number().int().positive().nullable(),
  stacksWithBatch: z.boolean(),
  note: z.string().min(1),
});

export const BatchPolicySchema = z.object({
  supported: z.boolean(),
  discountRate: z.number().min(0).max(1),
  windowLabel: z.string().min(1),
});

export const ModelPricingEntrySchema = z
  .object({
    id: z.string().min(1),
    provider: ProviderIdSchema,
    providerLabel: z.string().min(1),
    displayName: z.string().min(1),
    tier: ModelTierRoleSchema,
    status: VerificationStatusSchema,
    includedInEngine: z.boolean(),
    pricingPer1M: PricingRatesSchema,
    caching: CachingPolicySchema,
    batch: BatchPolicySchema,
    contextWindowTokens: z.number().int().positive(),
    longContextThresholdTokens: z.number().int().positive().nullable(),
    officialPricingUrl: z.string().url(),
    checkedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    limitations: z.string().min(1),
  })
  .superRefine((entry, ctx) => {
    if (entry.includedInEngine) {
      if (entry.status !== "verified") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Model ${entry.id} cannot be included in engine while status is ${entry.status}`,
        });
      }
      if (
        entry.pricingPer1M.inputUsd === null ||
        entry.pricingPer1M.outputUsd === null
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Model ${entry.id} is included in engine but missing input or output USD price`,
        });
      }
    }
    if (entry.batch.supported && entry.batch.discountRate > 0 && entry.includedInEngine) {
      if (
        entry.pricingPer1M.batchInputUsd === null ||
        entry.pricingPer1M.batchOutputUsd === null
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Model ${entry.id} marks batch discount without batch input/output rates`,
        });
      }
    }
  });

export type ModelPricingEntry = z.infer<typeof ModelPricingEntrySchema>;

export const PricingCatalogSchema = z
  .array(ModelPricingEntrySchema)
  .min(1)
  .superRefine((entries, ctx) => {
    const seenIds = new Set<string>();
    const providers = new Set<ProviderId>();

    for (const entry of entries) {
      if (seenIds.has(entry.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate model ID detected: ${entry.id}`,
        });
      }
      seenIds.add(entry.id);
      if (entry.includedInEngine) {
        providers.add(entry.provider);
      }
    }

    for (const requiredProvider of ProviderIdSchema.options) {
      if (!providers.has(requiredProvider)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Required provider ${requiredProvider} has no verified engine-eligible models`,
        });
      }
    }
  });
