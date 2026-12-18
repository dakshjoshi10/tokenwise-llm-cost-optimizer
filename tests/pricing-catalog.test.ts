import { describe, expect, it } from "vitest";
import {
  PRICING_CATALOG,
  getEngineModels,
  getModelById,
  getModelsByProvider,
} from "@/lib/pricing/catalog";
import { ModelPricingEntrySchema, ProviderIdSchema } from "@/types/pricing";

describe("TokenWise verified pricing catalog", () => {
  it("covers all required provider categories including hosted open-weight providers", () => {
    const engineModels = getEngineModels();
    const providers = new Set(engineModels.map((model) => model.provider));

    for (const requiredProvider of ProviderIdSchema.options) {
      expect(providers.has(requiredProvider)).toBe(true);
    }
  });

  it("excludes unverified, deprecated, and enterprise-custom entries from the calculation engine", () => {
    for (const entry of PRICING_CATALOG) {
      if (entry.status !== "verified") {
        expect(entry.includedInEngine).toBe(false);
      } else {
        expect(entry.pricingPer1M.inputUsd).not.toBeNull();
        expect(entry.pricingPer1M.outputUsd).not.toBeNull();
      }
    }
  });

  it("rejects schema validation if an unverified or deprecated entry is enabled in the engine", () => {
    const previewModel = PRICING_CATALOG.find((m) => m.id === "mistral-5-flash");
    expect(previewModel).toBeDefined();

    const invalidPreview = ModelPricingEntrySchema.safeParse({
      ...previewModel,
      includedInEngine: true,
    });
    expect(invalidPreview.success).toBe(false);

    const deprecatedModel = PRICING_CATALOG.find((m) => m.id === "codestral-2508");
    expect(deprecatedModel).toBeDefined();
    expect(deprecatedModel?.includedInEngine).toBe(false);
  });

  it("preserves audited provider-specific batch, caching, and threshold rules", () => {
    const openaiAstra = getModelById("gpt-6.3-astra");
    expect(openaiAstra?.caching.stacksWithBatch).toBe(true);
    expect(openaiAstra?.caching.minPrefixTokens).toBe(1024);

    const claudeSonnet = getModelById("claude-sonnet-5-5");
    expect(claudeSonnet?.caching.stacksWithBatch).toBe(true);
    expect(claudeSonnet?.caching.minPrefixTokens).toBe(512);

    const geminiFlash = getModelById("gemini-3.8-flash");
    expect(geminiFlash?.caching.minPrefixTokens).toBe(4096);

    const mistralSmall = getModelById("mistral-small-4-0-26-03");
    expect(mistralSmall?.caching.supported).toBe(false);

    const deepseekPro = getModelById("deepseek-v4-pro");
    expect(deepseekPro?.batch.supported).toBe(false);

    const groqOss = getModelById("openai/gpt-oss-120b");
    expect(groqOss?.caching.stacksWithBatch).toBe(false);

    const togetherPro = getModelById("moonshotai/Kimi-K3.1-Pro");
    expect(togetherPro?.batch.discountRate).toBe(0);

    expect(getModelsByProvider("openai").length).toBeGreaterThanOrEqual(3);
    expect(getModelsByProvider("together").length).toBe(3);
  });
});
