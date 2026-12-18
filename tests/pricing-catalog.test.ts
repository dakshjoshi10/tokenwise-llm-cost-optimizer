import { describe, expect, it } from "vitest";
import {
  PRICING_CATALOG,
  getEngineModels,
  getModelById,
  getModelsByProvider,
} from "@/lib/pricing/catalog";
import { ModelPricingEntrySchema, ProviderIdSchema } from "@/types/pricing";

describe("TokenWise verified pricing catalog", () => {
  it("covers all six required provider categories with verified engine models", () => {
    const engineModels = getEngineModels();
    const providers = new Set(engineModels.map((model) => model.provider));

    for (const requiredProvider of ProviderIdSchema.options) {
      expect(providers.has(requiredProvider)).toBe(true);
    }
  });

  it("excludes unverified and enterprise-custom entries from the calculation engine", () => {
    for (const entry of PRICING_CATALOG) {
      if (entry.status !== "verified") {
        expect(entry.includedInEngine).toBe(false);
      } else {
        expect(entry.pricingPer1M.inputUsd).not.toBeNull();
        expect(entry.pricingPer1M.outputUsd).not.toBeNull();
      }
    }
  });

  it("rejects schema validation if an unverified entry is accidentally enabled in the engine", () => {
    const sample = PRICING_CATALOG.find((m) => m.id === "mistral-large-4-preview");
    expect(sample).toBeDefined();

    const invalidResult = ModelPricingEntrySchema.safeParse({
      ...sample,
      includedInEngine: true,
    });
    expect(invalidResult.success).toBe(false);
  });

  it("preserves documented provider-specific batch and caching rules", () => {
    const deepseekPro = getModelById("deepseek-v4-pro");
    expect(deepseekPro?.batch.supported).toBe(false);

    const groqOss = getModelById("openai/gpt-oss-120b");
    expect(groqOss?.caching.stacksWithBatch).toBe(false);

    const claudeSonnet = getModelById("claude-sonnet-5-5");
    expect(claudeSonnet?.caching.stacksWithBatch).toBe(true);

    const openaiModels = getModelsByProvider("openai");
    expect(openaiModels.length).toBeGreaterThanOrEqual(3);
  });
});
