import { describe, expect, it } from "vitest";
import {
  ASSUMED_METERLINE_DISCOUNT_RATE,
  buildIllustrativeSampleReport,
} from "@/config/sample-report";

describe("Illustrative sample report arithmetic reconciliation", () => {
  it("derives exact baseline, workload-optimized, Meterline, and annual totals without double-counting", () => {
    const report = buildIllustrativeSampleReport();

    // Per-line reconciliation against verified OpenAI & Anthropic catalog rates
    const supportLine = report.lines.find((l) => l.id === "support-chat");
    const taggingLine = report.lines.find((l) => l.id === "ticket-tagging");

    expect(supportLine).toBeDefined();
    expect(supportLine?.baselineMonthlyUsd).toBe(1280);
    expect(supportLine?.downgradeSavingsUsd).toBe(960);
    expect(supportLine?.cachingSavingsUsd).toBe(76);
    expect(supportLine?.batchSavingsUsd).toBe(0);
    expect(supportLine?.optimizedMonthlyUsd).toBe(244);

    expect(taggingLine).toBeDefined();
    expect(taggingLine?.baselineMonthlyUsd).toBe(340);
    expect(taggingLine?.downgradeSavingsUsd).toBe(323);
    expect(taggingLine?.cachingSavingsUsd).toBe(0);
    expect(taggingLine?.batchSavingsUsd).toBe(8.5);
    expect(taggingLine?.optimizedMonthlyUsd).toBe(8.5);

    // Aggregate reconciliation
    const sumBaselines = report.lines.reduce(
      (sum, l) => sum + l.baselineMonthlyUsd,
      0,
    );
    const sumOptimizedLines = report.lines.reduce(
      (sum, l) => sum + l.optimizedMonthlyUsd,
      0,
    );

    expect(report.currentMonthlyUsd).toBe(sumBaselines);
    expect(report.currentMonthlyUsd).toBe(1620);

    expect(report.optimizedWorkloadMonthlyUsd).toBe(sumOptimizedLines);
    expect(report.optimizedWorkloadMonthlyUsd).toBe(252.5);

    expect(report.meterlineDiscountRate).toBe(ASSUMED_METERLINE_DISCOUNT_RATE);
    expect(report.meterlineOptionalDiscountUsd).toBe(50.5);
    expect(report.finalWithMeterlineMonthlyUsd).toBe(202);

    expect(report.totalMonthlySavingsUsd).toBe(
      report.currentMonthlyUsd - report.finalWithMeterlineMonthlyUsd,
    );
    expect(report.totalMonthlySavingsUsd).toBe(1418);
    expect(report.potentialAnnualSavingsUsd).toBe(17016);
    expect(report.potentialAnnualSavingsUsd).toBe(
      report.totalMonthlySavingsUsd * 12,
    );

    // Lever breakdown must sum exactly to total monthly savings
    const sumLevers =
      Math.round(
        report.levers.reduce((sum, lever) => sum + lever.savingsUsd, 0) * 100,
      ) / 100;
    expect(sumLevers).toBe(report.totalMonthlySavingsUsd);
  });
});
