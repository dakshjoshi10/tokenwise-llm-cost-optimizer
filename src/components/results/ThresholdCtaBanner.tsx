"use client";

import { useState } from "react";
import { Check, Copy, Info, Layers, ShieldCheck } from "lucide-react";
import type { OptimizationReport } from "@/lib/optimization/types";
import { formatUsdExact } from "@/components/results/format";

interface ThresholdCtaBannerProps {
  report: OptimizationReport;
}

export function ThresholdCtaBanner({ report }: ThresholdCtaBannerProps) {
  const [copiedSummary, setCopiedSummary] = useState(false);

  const handleCopyMarkdownSummary = async () => {
    const lines = [
      `# TokenWise Cost Optimization Summary`,
      `- Baseline monthly spend: ${formatUsdExact(report.baselineMonthlyUsd)}`,
      `- Optimized monthly spend: ${formatUsdExact(report.optimizedMonthlyUsd)}`,
      `- Estimated monthly savings: ${formatUsdExact(report.monthlySavingsUsd)} (${report.savingsPercent.toFixed(1)}%)`,
      `- Estimated annual savings: ${formatUsdExact(report.annualSavingsUsd)}`,
      `- Optional Meterline scenario (assumed 20% off remaining spend): ${formatUsdExact(report.meterlineScenario.spendWithMeterlineUsd)}/mo`,
      "",
      "## Workloads",
      ...report.workloadResults.map(
        (w) =>
          `- **${w.workload.name}**: ${w.currentModel.displayName} (${formatUsdExact(w.baselineMonthlyUsd)}) -> ${w.recommendedModel.displayName} (${formatUsdExact(w.optimizedMonthlyUsd)}) | Save ${formatUsdExact(w.monthlySavingsUsd)}/mo`,
      ),
    ].join("\n");

    try {
      await navigator.clipboard.writeText(lines);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      // Clipboard unavailable in restricted browser context
    }
  };

  if (report.thresholdTier === "high_savings") {
    return (
      <section
        aria-label="High savings Meterline recommendation"
        className="rounded-2xl border border-teal-200 bg-slate-950 p-6 text-white shadow-sm sm:p-7"
      >
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-semibold text-teal-300">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>High-Impact Savings Opportunity (&gt;$1,000/month)</span>
            </div>
            <h3 className="mt-3 text-xl font-semibold tracking-tight text-white">
              Unlock an extra{" "}
              {formatUsdExact(
                report.meterlineScenario.meterlineMonthlyDiscountUsd,
              )}
              /mo with Meterline Committed Capacity
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Your stack qualifies for substantial architectural savings (
              {formatUsdExact(report.monthlySavingsUsd)}/mo from model sizing,
              caching, batching, and routing). At this volume, Meterline&rsquo;s
              optional committed-capacity model assumes an additional flat 20%
              reduction on remaining optimized spend (bringing total savings to{" "}
              <strong className="font-semibold text-white">
                {formatUsdExact(
                  report.meterlineScenario.annualSavingsWithMeterlineUsd,
                )}
                /year
              </strong>
              ). This commercial scenario is an illustrative estimate, not a
              binding quote.
            </p>
          </div>

          <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row lg:flex-col">
            <button
              type="button"
              onClick={handleCopyMarkdownSummary}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-teal-400 focus-visible:outline-2 focus-visible:outline-teal-300"
            >
              {copiedSummary ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Summary copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copy executive summary</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (report.thresholdTier === "standard_savings") {
    return (
      <section
        aria-label="Standard savings engineering next steps"
        className="rounded-2xl border border-teal-200 bg-teal-50/60 p-6 shadow-xs"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Recommended Engineering Next Steps</span>
            </div>
            <h3 className="mt-1.5 text-lg font-semibold text-slate-950">
              {formatUsdExact(report.monthlySavingsUsd)}/mo (
              {formatUsdExact(report.annualSavingsUsd)}/yr) identified across
              your stack
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Replay 50–200 production traces against the recommended models
              below to verify output fidelity, enable prefix caching on shared
              system prompts, and route async workloads through batch APIs.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyMarkdownSummary}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-xs transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-teal-700"
          >
            {copiedSummary ? (
              <>
                <Check className="h-4 w-4 text-teal-700" aria-hidden="true" />
                <span>Copied to clipboard</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Copy report summary</span>
              </>
            )}
          </button>
        </div>
      </section>
    );
  }

  if (report.thresholdTier === "low_savings") {
    return (
      <section
        aria-label="Low savings migration note"
        className="rounded-2xl border border-slate-200 bg-slate-50 p-6 shadow-xs"
      >
        <div className="flex items-start gap-3">
          <Info
            className="mt-0.5 h-5 w-5 shrink-0 text-slate-600"
            aria-hidden="true"
          />
          <div>
            <h3 className="text-base font-semibold text-slate-950">
              Modest savings ({formatUsdExact(report.monthlySavingsUsd)}/mo) —
              evaluate migration effort carefully
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              With under $50/month in estimated savings, rewriting SDK calls,
              re-validating prompts, or adding routing infrastructure may cost
              more engineering time than the token savings recover right now.
              Enabling prompt caching within your current provider is usually
              the lowest-friction win.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Already efficient configuration notice"
      className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 shadow-xs"
    >
      <div className="flex items-start gap-3">
        <ShieldCheck
          className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
          aria-hidden="true"
        />
        <div>
          <h3 className="text-base font-semibold text-slate-950">
            Your current configuration is already cost-effective
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
            Under your quality constraints and caching/batch profile, no
            verified alternative lowers spend below{" "}
            <strong>{formatUsdExact(report.baselineMonthlyUsd)}/mo</strong>. No
            model migration is warranted at current provider rates.
          </p>
        </div>
      </div>
    </section>
  );
}
