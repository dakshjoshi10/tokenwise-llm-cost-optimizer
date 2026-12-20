import { describe, expect, it } from "vitest";
import {
  calculateBaseCostComponents,
  calculateOptimizationReport,
  determineThresholdTier,
  evaluateCaching,
  evaluateCandidateOnWorkload,
  resolveEffectiveRates,
} from "@/lib/optimization";
import { getModelById } from "@/lib/pricing/catalog";
import { DEFAULT_OPTIMIZATION_ASSUMPTIONS } from "@/lib/validation/workload";
import type { WorkloadInput } from "@/types/workload";

const baseWorkload = (overrides: Partial<WorkloadInput> = {}): WorkloadInput => ({
  id: "wl-test-1",
  name: "Test Workload",
  provider: "openai",
  modelId: "gpt-6.2-sol",
  monthlyRequests: 40_000,
  avgInputTokens: 2_000,
  avgOutputTokens: 500,
  taskCategory: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixPercent: 0,
  batchEligiblePercent: 0,
  ...overrides,
});

describe("Deterministic Cost Optimization Engine", () => {
  it("1. computes baseline input and output costs deterministically", () => {
    const model = getModelById("gpt-6.2-sol")!;
    const rates = resolveEffectiveRates(model, 2_000, DEFAULT_OPTIMIZATION_ASSUMPTIONS);
    // 40,000 * 2,000 = 80M input @ $2.00 = $160.00; 40,000 * 500 = 20M output @ $10.00 = $200.00
    const res = calculateBaseCostComponents(
      { monthlyRequests: 40_000, avgInputTokens: 2_000, avgOutputTokens: 500 },
      rates,
    );
    expect(res.inputCostUsd).toBeCloseTo(160, 8);
    expect(res.outputCostUsd).toBeCloseTo(200, 8);
    expect(res.totalUsd).toBeCloseTo(360, 8);
  });

  it("2. reconciles monthly and annual savings accurately", () => {
    const report = calculateOptimizationReport([baseWorkload()]);
    expect(report.baselineMonthlyUsd).toBeCloseTo(360, 8);
    expect(report.monthlySavingsUsd).toBeCloseTo(
      report.baselineMonthlyUsd - report.optimizedMonthlyUsd,
      8,
    );
    expect(report.annualSavingsUsd).toBeCloseTo(report.monthlySavingsUsd * 12, 8);
    const leverSum =
      report.levers.downgradeSavingsUsd +
      report.levers.cachingSavingsUsd +
      report.levers.batchSavingsUsd +
      report.levers.routingSavingsUsd;
    expect(leverSum).toBeCloseTo(report.monthlySavingsUsd, 8);
  });

  it("3. enforces quality tier constraints and agentic safety exclusions", () => {
    const frontierReport = calculateOptimizationReport([
      baseWorkload({
        provider: "anthropic",
        modelId: "claude-fable-5-2",
        taskCategory: "agentic_multistep",
        qualityRequirement: "must_stay_frontier",
      }),
    ]);
    const wlFrontier = frontierReport.workloadResults[0]!;
    expect(wlFrontier.recommendedModel.tierForTask).toBe("tier1_frontier");
    expect(wlFrontier.routing.applied).toBe(false);
    for (const alt of wlFrontier.topAlternatives) {
      expect(alt.tierForTask).toBe("tier1_frontier");
    }

    // Agentic "cheapest_that_works" must NEVER recommend sub-AA-25 excluded models
    const agenticCheapest = calculateOptimizationReport([
      baseWorkload({
        provider: "openai",
        modelId: "gpt-6.3-astra",
        taskCategory: "agentic_multistep",
        qualityRequirement: "cheapest_that_works",
      }),
    ]);
    const wlAgentic = agenticCheapest.workloadResults[0]!;
    const recommendedId = wlAgentic.recommendedModel.id;
    expect([
      "gpt-6-luna",
      "gemini-3.5-flash-lite",
      "mistral-small-4-0-26-03",
      "openai/gpt-oss-120b",
      "openai/gpt-oss-20b",
    ]).not.toContain(recommendedId);
  });

  it("4. filters out models exceeding context-window limits", () => {
    // 280k total tokens exceeds 131k Groq and 256k Mistral Small/Ministral
    const report = calculateOptimizationReport([
      baseWorkload({
        provider: "openai",
        modelId: "gpt-6.3-astra",
        avgInputTokens: 260_000,
        avgOutputTokens: 20_000,
        qualityRequirement: "cheapest_that_works",
      }),
    ]);
    const wl = report.workloadResults[0]!;
    expect([
      "openai/gpt-oss-20b",
      "openai/gpt-oss-120b",
      "mistral-small-4-0-26-03",
      "ministral-3-3b-25-12",
      "meta-models/Muse-Glimmer-30B",
    ]).not.toContain(wl.recommendedModel.id);
    for (const alt of wl.topAlternatives) {
      const m = getModelById(alt.modelId)!;
      expect(m.contextWindowTokens).toBeGreaterThanOrEqual(280_000);
    }
  });

  it("5. produces zero caching savings when caching is unsupported or below min tokens", () => {
    const unsupportedModel = getModelById("ministral-3-3b-25-12")!;
    const evalUnsupported = evaluateCandidateOnWorkload(
      baseWorkload({
        provider: "mistral",
        modelId: "ministral-3-3b-25-12",
        repeatedPrefixPercent: 80,
      }),
      unsupportedModel,
      DEFAULT_OPTIMIZATION_ASSUMPTIONS,
    );
    expect(evalUnsupported.cachingSavingsUsd).toBe(0);
    expect(evalUnsupported.unsupportedMechanisms).toContain(
      "Prompt caching (unsupported by model)",
    );

    // OpenAI min 1,024 tokens: 1,000 * 50% = 500 repeated tokens < 1,024 -> $0 caching
    const astraModel = getModelById("gpt-6.3-astra")!;
    const evalTooShort = evaluateCandidateOnWorkload(
      baseWorkload({
        provider: "openai",
        modelId: "gpt-6.3-astra",
        avgInputTokens: 1_000,
        repeatedPrefixPercent: 50,
      }),
      astraModel,
      DEFAULT_OPTIMIZATION_ASSUMPTIONS,
    );
    expect(evalTooShort.cachingSavingsUsd).toBe(0);
    expect(evalTooShort.cachingWarning).toContain("1,024");
  });

  it("6. accurately calculates cache read discounts alongside cache write surcharges", () => {
    const haiku = getModelById("claude-haiku-5-5")!;
    const rates = resolveEffectiveRates(haiku, 2_000, DEFAULT_OPTIMIZATION_ASSUMPTIONS);
    // 100k reqs * 1,000 repeated tokens (50% of 2,000) = 100M repeated tokens.
    // Standard input = $0.10/1M; 75% hit @ $0.01 + 25% miss @ $0.125 = $0.03875/1M.
    // Net savings = 100 * (0.10 - 0.03875) = $6.125
    const cachingRes = evaluateCaching(
      {
        monthlyRequests: 100_000,
        avgInputTokens: 2_000,
        repeatedPrefixPercent: 50,
        batchEligiblePercent: 0,
      },
      haiku,
      rates,
      { ...DEFAULT_OPTIMIZATION_ASSUMPTIONS, cacheHitRatePercent: 75 },
    );
    expect(cachingRes.eligible).toBe(true);
    expect(cachingRes.fullTrafficSavingsUsd).toBeCloseTo(6.125, 6);
  });

  it("7. applies batch discounts strictly to the batch-eligible share of requests", () => {
    const gptOss20 = getModelById("openai/gpt-oss-20b")!;
    // Base cost for 1M reqs @ 1,000 in ($0.17) + 0 out: $170.00
    // 40% batch-eligible * 50% batch discount = 20% = $34.00
    const evalBatch = evaluateCandidateOnWorkload(
      baseWorkload({
        provider: "groq",
        modelId: "openai/gpt-oss-20b",
        monthlyRequests: 1_000_000,
        avgInputTokens: 1_000,
        avgOutputTokens: 0,
        repeatedPrefixPercent: 0,
        batchEligiblePercent: 40,
      }),
      gptOss20,
      DEFAULT_OPTIMIZATION_ASSUMPTIONS,
    );
    expect(evalBatch.baseMonthlyUsd).toBeCloseTo(170, 6);
    expect(evalBatch.batchSavingsUsd).toBeCloseTo(34, 6);
    expect(evalBatch.netMonthlyUsd).toBeCloseTo(136, 6);
  });

  it("8. produces zero batch savings for providers without batch discounts", () => {
    const deepseekFlash = getModelById("deepseek-flash")!;
    const evalDeepSeek = evaluateCandidateOnWorkload(
      baseWorkload({
        provider: "deepseek",
        modelId: "deepseek-flash",
        batchEligiblePercent: 100,
      }),
      deepseekFlash,
      DEFAULT_OPTIMIZATION_ASSUMPTIONS,
    );
    expect(evalDeepSeek.batchSavingsUsd).toBe(0);
    expect(evalDeepSeek.unsupportedMechanisms).toContain(
      "Batch API (unsupported on DeepSeek)",
    );

    const togetherFlash = getModelById("zai-org/GLM-5.3-Flash")!;
    const evalTogether = evaluateCandidateOnWorkload(
      baseWorkload({
        provider: "together",
        modelId: "zai-org/GLM-5.3-Flash",
        batchEligiblePercent: 100,
      }),
      togetherFlash,
      DEFAULT_OPTIMIZATION_ASSUMPTIONS,
    );
    expect(evalTogether.batchSavingsUsd).toBe(0);
    expect(evalTogether.unsupportedMechanisms).toContain(
      "Batch discount (0% text discount on Together AI (Open-Weight))",
    );
  });

  it("9. applies intelligent routing on 'good_enough' without exceeding remaining spend or safety bounds", () => {
    // Code generation under "good_enough" keeps primary 75% on Tier 2 (deepseek-flash $0.30/$1.20)
    // and routes 25% of routine queries to benchmark-backed Tier 3 (claude-haiku-5-5 or gpt-6-luna $0.10/$0.50)
    const report = calculateOptimizationReport(
      [
        baseWorkload({
          provider: "anthropic",
          modelId: "claude-opus-5-5",
          monthlyRequests: 100_000,
          avgInputTokens: 1_000,
          avgOutputTokens: 1_000,
          taskCategory: "code_generation",
          qualityRequirement: "good_enough",
        }),
      ],
      { ...DEFAULT_OPTIMIZATION_ASSUMPTIONS, routingSplitPercent: 25 },
    );
    const wl = report.workloadResults[0]!;
    expect(wl.routing.applied).toBe(true);
    expect(wl.routing.routedRequestSharePercent).toBe(25);
    expect(wl.levers.routingSavingsUsd).toBeGreaterThan(0);
    expect(wl.optimizedMonthlyUsd).toBeCloseTo(
      wl.costAfterBatchUsd - wl.levers.routingSavingsUsd,
      8,
    );

    // "cheapest_that_works" already downgrades 100% of traffic -> routingSavings must be 0
    const cheapestReport = calculateOptimizationReport([
      baseWorkload({
        provider: "anthropic",
        modelId: "claude-opus-5-5",
        taskCategory: "code_generation",
        qualityRequirement: "cheapest_that_works",
      }),
    ]);
    expect(cheapestReport.levers.routingSavingsUsd).toBe(0);
  });

  it("10. applies Meterline 20% discount strictly to remaining post-optimization spend", () => {
    const report = calculateOptimizationReport([baseWorkload()]);
    expect(report.meterlineScenario.isAssumedCommercialScenario).toBe(true);
    expect(report.meterlineScenario.meterlineMonthlyDiscountUsd).toBeCloseTo(
      report.optimizedMonthlyUsd * 0.2,
      8,
    );
    expect(report.meterlineScenario.spendWithMeterlineUsd).toBeCloseTo(
      report.optimizedMonthlyUsd * 0.8,
      8,
    );
    expect(report.meterlineScenario.meterlineMonthlyDiscountUsd).toBeLessThan(
      report.baselineMonthlyUsd * 0.2,
    );
  });

  it("11. never double-counts overlapping caching and batch mechanisms (both stacking & non-stacking)", () => {
    // A. Stacking (OpenAI GPT-6.3 Astra under must_stay_frontier where no downgrade occurs:
    // Verify batch 50% runs on remaining post-cache cost, NOT on baseline!)
    const stackReport = calculateOptimizationReport([
      baseWorkload({
        provider: "openai",
        modelId: "gpt-6.3-astra",
        monthlyRequests: 10_000,
        avgInputTokens: 4_000,
        avgOutputTokens: 0,
        taskCategory: "chat",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixPercent: 80,
        batchEligiblePercent: 50,
      }),
    ]);
    const wlStack = stackReport.workloadResults[0]!;
    expect(wlStack.levers.cachingSavingsUsd).toBeGreaterThan(0);
    // Batch savings must equal 50% of costAfterCaching * 50% batch share = 0.25 * costAfterCaching
    // Wait: if downgrade selected gemini-4-neon ($3/$15), caching + batch run on gemini-4-neon!
    expect(wlStack.levers.batchSavingsUsd).toBeCloseTo(
      wlStack.costAfterCachingUsd * 0.5 * 0.5,
      6,
    );
    expect(
      wlStack.levers.downgradeSavingsUsd +
        wlStack.levers.cachingSavingsUsd +
        wlStack.levers.batchSavingsUsd +
        wlStack.levers.routingSavingsUsd,
    ).toBeCloseTo(wlStack.monthlySavingsUsd, 8);

    // B. Non-stacking (Groq GPT-OSS 20B): 80% repeated prefix + 50% batch -> batch slice gets batch ONLY; real-time slice gets cache ONLY
    const gptOss20 = getModelById("openai/gpt-oss-20b")!;
    const evalNonStack = evaluateCandidateOnWorkload(
      baseWorkload({
        provider: "groq",
        modelId: "openai/gpt-oss-20b",
        monthlyRequests: 100_000,
        avgInputTokens: 2_000,
        avgOutputTokens: 500,
        repeatedPrefixPercent: 80,
        batchEligiblePercent: 50,
      }),
      gptOss20,
      { ...DEFAULT_OPTIMIZATION_ASSUMPTIONS, cacheHitRatePercent: 100 },
    );
    // Base = 200M * 0.17 + 50M * 0.36 = $34 + $18 = $52.00.
    // Real-time 50%: base $26, caching saves 50% * (80% * 200M) * (0.17 - 0.085)/1M = 80 * 0.085 = $6.80.
    // Batch 50%: base $26, batch saves 50% * $26 = $13.00 (no cache stacked on batch slice!).
    expect(evalNonStack.baseMonthlyUsd).toBeCloseTo(52, 6);
    expect(evalNonStack.cachingSavingsUsd).toBeCloseTo(6.8, 6);
    expect(evalNonStack.batchSavingsUsd).toBeCloseTo(13, 6);
    expect(evalNonStack.netMonthlyUsd).toBeCloseTo(52 - 6.8 - 13, 6);
  });

  it("12. aggregates multiple workloads accurately and reconciles every lever", () => {
    const wl1 = baseWorkload({ id: "w1", name: "Support Chat" });
    const wl2 = baseWorkload({
      id: "w2",
      name: "Ticket Tagging",
      provider: "anthropic",
      modelId: "claude-sonnet-5-5",
      monthlyRequests: 200_000,
      avgInputTokens: 1_200,
      avgOutputTokens: 120,
      taskCategory: "classification_extraction",
      qualityRequirement: "cheapest_that_works",
      repeatedPrefixPercent: 50,
      batchEligiblePercent: 100,
    });

    const report = calculateOptimizationReport([wl1, wl2]);
    const [r1, r2] = report.workloadResults;
    expect(report.baselineMonthlyUsd).toBeCloseTo(
      r1!.baselineMonthlyUsd + r2!.baselineMonthlyUsd,
      8,
    );
    expect(report.optimizedMonthlyUsd).toBeCloseTo(
      r1!.optimizedMonthlyUsd + r2!.optimizedMonthlyUsd,
      8,
    );
    expect(report.monthlySavingsUsd).toBeCloseTo(
      r1!.monthlySavingsUsd + r2!.monthlySavingsUsd,
      8,
    );
    expect(report.levers.downgradeSavingsUsd).toBeCloseTo(
      r1!.levers.downgradeSavingsUsd + r2!.levers.downgradeSavingsUsd,
      8,
    );
    expect(report.levers.cachingSavingsUsd).toBeCloseTo(
      r1!.levers.cachingSavingsUsd + r2!.levers.cachingSavingsUsd,
      8,
    );
    expect(report.levers.batchSavingsUsd).toBeCloseTo(
      r1!.levers.batchSavingsUsd + r2!.levers.batchSavingsUsd,
      8,
    );
    expect(report.levers.routingSavingsUsd).toBeCloseTo(
      r1!.levers.routingSavingsUsd + r2!.levers.routingSavingsUsd,
      8,
    );
  });

  it("13. rejects malformed, negative, NaN, excluded, or mismatched inputs", () => {
    expect(() =>
      calculateOptimizationReport([baseWorkload({ monthlyRequests: -5 })]),
    ).toThrow();
    expect(() =>
      calculateOptimizationReport([baseWorkload({ avgInputTokens: Number.NaN })]),
    ).toThrow();
    expect(() =>
      calculateOptimizationReport([
        baseWorkload({ provider: "mistral", modelId: "mistral-5-flash" }),
      ]),
    ).toThrow();
    expect(() =>
      calculateOptimizationReport([
        baseWorkload({ provider: "openai", modelId: "claude-opus-5-5" }),
      ]),
    ).toThrow();
    expect(() => calculateOptimizationReport([])).toThrow();
  });

  it("14. handles already-efficient workloads and classifies threshold tiers accurately", () => {
    const efficient = calculateOptimizationReport([
      baseWorkload({
        provider: "mistral",
        modelId: "ministral-3-3b-25-12",
        monthlyRequests: 10_000,
        avgInputTokens: 500,
        avgOutputTokens: 500,
        taskCategory: "chat",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixPercent: 0,
        batchEligiblePercent: 0,
      }),
    ]);
    expect(efficient.monthlySavingsUsd).toBe(0);
    expect(efficient.thresholdTier).toBe("already_efficient");
    expect(determineThresholdTier(1_250)).toBe("high_savings");
    expect(determineThresholdTier(250)).toBe("standard_savings");
    expect(determineThresholdTier(25)).toBe("low_savings");
    expect(determineThresholdTier(0)).toBe("already_efficient");
  });

  it("15. applies long-context pricing bands for OpenAI >272k and Haiku >100k", () => {
    const astra = getModelById("gpt-6.3-astra")!;
    const astraLongRates = resolveEffectiveRates(
      astra,
      300_000,
      DEFAULT_OPTIMIZATION_ASSUMPTIONS,
    );
    expect(astraLongRates.longContextApplied).toBe(true);
    expect(astraLongRates.inputUsd).toBe(16);
    expect(astraLongRates.outputUsd).toBe(60);

    const haiku = getModelById("claude-haiku-5-5")!;
    const haikuLongRates = resolveEffectiveRates(
      haiku,
      150_000,
      DEFAULT_OPTIMIZATION_ASSUMPTIONS,
    );
    expect(haikuLongRates.longContextApplied).toBe(true);
    expect(haikuLongRates.inputUsd).toBe(0.5);
    expect(haikuLongRates.outputUsd).toBe(2.5);
  });

  it("16. excludes unscored [D] provisional models from automated primary switches and routing", () => {
    const unscoredIds = [
      "gemini-3.8-flash",
      "ministral-3-3b-25-12",
      "openai/gpt-oss-20b",
      "openai/gpt-oss-120b",
      "mistral-small-4-0-26-03",
      "meta-models/Muse-Glimmer-30B",
    ];
    const report = calculateOptimizationReport([
      baseWorkload({
        provider: "openai",
        modelId: "gpt-6.2-sol",
        monthlyRequests: 50_000,
        avgInputTokens: 500,
        avgOutputTokens: 1_500,
        taskCategory: "chat",
        qualityRequirement: "cheapest_that_works",
      }),
      baseWorkload({
        id: "wl-test-2",
        provider: "anthropic",
        modelId: "claude-sonnet-5-5",
        monthlyRequests: 50_000,
        avgInputTokens: 500,
        avgOutputTokens: 1_500,
        taskCategory: "code_generation",
        qualityRequirement: "good_enough",
      }),
    ]);

    for (const res of report.workloadResults) {
      expect(unscoredIds).not.toContain(res.recommendedModel.id);
      if (res.routing.targetModelId) {
        expect(unscoredIds).not.toContain(res.routing.targetModelId);
      }
      for (const alt of res.topAlternatives) {
        expect(unscoredIds).not.toContain(alt.modelId);
      }
    }
  });
});
