"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import {
  BookOpen,
  ChevronDown,
  Edit3,
  ExternalLink,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import type { OptimizationReport } from "@/lib/optimization/types";
import {
  formatPercent,
  formatUsdExact,
} from "@/components/results/format";
import { LeadCaptureCard } from "@/components/results/LeadCaptureCard";
import type { ChartableReport } from "@/components/results/SavingsCharts";
import {
  type SavedShareInfo,
  ShareReportCard,
} from "@/components/results/ShareReportCard";
import { ThresholdCtaBanner } from "@/components/results/ThresholdCtaBanner";
import { WorkloadResultCard } from "@/components/results/WorkloadResultCard";

const SavingsCharts = dynamic(
  () =>
    import("@/components/results/SavingsCharts").then(
      (mod) => mod.SavingsCharts,
    ),
  {
    ssr: false,
    loading: () => (
      <div
        aria-hidden="true"
        className="grid gap-5 lg:grid-cols-2"
      >
        <div className="h-[340px] rounded-2xl border border-slate-200 bg-white/80 p-5" />
        <div className="h-[340px] rounded-2xl border border-slate-200 bg-white/80 p-5" />
      </div>
    ),
  },
);

interface ResultsDashboardProps {
  report: OptimizationReport;
  onEditWorkloads: () => void;
  onRecalculate: () => void;
  onStartNewAnalysis: () => void;
}

export function ResultsDashboard({
  report,
  onEditWorkloads,
  onRecalculate,
  onStartNewAnalysis,
}: ResultsDashboardProps) {
  const [includeMeterline, setIncludeMeterline] = useState(false);
  const [showMethodology, setShowMethodology] = useState(false);
  const [savedShareByTimestamp, setSavedShareByTimestamp] = useState<
    Record<string, SavedShareInfo>
  >({});

  const savedShare = savedShareByTimestamp[report.generatedAt] ?? null;

  const reportIdempotencyKey = useMemo(
    () =>
      `rpt-${report.generatedAt}-${report.workloadResults.length}-${report.baselineMonthlyUsd.toFixed(2)}`,
    [
      report.generatedAt,
      report.workloadResults.length,
      report.baselineMonthlyUsd,
    ],
  );

  const chartData: ChartableReport = useMemo(
    () => ({
      levers: report.levers,
      monthlySavingsUsd: report.monthlySavingsUsd,
      meterlineScenario: report.meterlineScenario,
      workloadItems: report.workloadResults.map((item) => ({
        id: item.workload.id,
        name: item.workload.name,
        baselineMonthlyUsd: item.baselineMonthlyUsd,
        optimizedMonthlyUsd: item.optimizedMonthlyUsd,
        spendWithMeterlineUsd: item.spendWithMeterlineUsd,
      })),
    }),
    [report],
  );

  const displayedOptimizedUsd = includeMeterline
    ? report.meterlineScenario.spendWithMeterlineUsd
    : report.optimizedMonthlyUsd;
  const displayedMonthlySavingsUsd = includeMeterline
    ? report.meterlineScenario.monthlySavingsWithMeterlineUsd
    : report.monthlySavingsUsd;
  const displayedAnnualSavingsUsd = includeMeterline
    ? report.meterlineScenario.annualSavingsWithMeterlineUsd
    : report.annualSavingsUsd;
  const displayedSavingsPercent = includeMeterline
    ? report.meterlineScenario.savingsPercentWithMeterline
    : report.savingsPercent;

  return (
    <section
      aria-label="Optimization results dashboard"
      className="space-y-6"
    >
      {/* Results Action Bar + Optional Meterline Toggle */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-teal-800">
            Deterministic Cost Analysis · Pricing verified{" "}
            {report.catalogVerifiedDate}
          </p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-950 sm:text-2xl">
            Your Personalized Optimization Report
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onEditWorkloads}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-teal-700"
          >
            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit workloads</span>
          </button>
          <button
            type="button"
            onClick={onRecalculate}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-teal-700"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Recalculate</span>
          </button>
          <button
            type="button"
            onClick={onStartNewAnalysis}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-teal-700"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Start new analysis</span>
          </button>
        </div>
      </div>

      {/* Optional Commercial Scenario Toggle */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 sm:flex-row sm:items-center sm:px-5">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            Commercial Scenario View
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
            {report.meterlineScenario.disclaimer}
          </p>
        </div>

        <div
          role="group"
          aria-label="Toggle optional Meterline committed capacity discount"
          className="inline-flex max-w-full flex-wrap shrink-0 rounded-xl border border-slate-200 bg-white p-1 shadow-xs"
        >
          <button
            type="button"
            onClick={() => setIncludeMeterline(false)}
            aria-pressed={!includeMeterline}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              !includeMeterline
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-950"
            }`}
          >
            Standard Optimization
          </button>
          <button
            type="button"
            onClick={() => setIncludeMeterline(true)}
            aria-pressed={includeMeterline}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              includeMeterline
                ? "bg-teal-700 text-white"
                : "text-slate-600 hover:text-slate-950"
            }`}
          >
            + Assumed 20% Meterline
          </button>
        </div>
      </div>

      {/* 5 Headline Financial Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">
            Current monthly spend
          </p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-950 tabular-nums">
            {formatUsdExact(report.baselineMonthlyUsd)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Verified published list rates
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">
            {includeMeterline
              ? "Spend with Meterline (optional)"
              : "Optimized monthly spend"}
          </p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-950 tabular-nums">
            {formatUsdExact(displayedOptimizedUsd)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {includeMeterline
              ? `Includes -${formatUsdExact(report.meterlineScenario.meterlineMonthlyDiscountUsd)}/mo assumed discount`
              : "Before optional Meterline discount"}
          </p>
        </div>

        <div className="rounded-2xl border border-[#080F1E] bg-[#080F1E] p-5 text-white shadow-xs">
          <p className="text-xs font-semibold text-slate-300">Monthly savings</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-[#34D399] tabular-nums">
            {formatUsdExact(displayedMonthlySavingsUsd)}
          </p>
          <p className="mt-1 text-xs text-slate-300">
            Reconciled across all levers
          </p>
        </div>

        <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-5 shadow-xs">
          <p className="text-xs font-semibold text-teal-900">Annual savings</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-teal-950 tabular-nums">
            {formatUsdExact(displayedAnnualSavingsUsd)}
          </p>
          <p className="mt-1 text-xs text-teal-800">12-month projected delta</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Spend reduction</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-950 tabular-nums">
            {formatPercent(displayedSavingsPercent)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Estimate — validate quality first
          </p>
        </div>
      </div>

      {/* Recharts Visualizations + Accessible Tables */}
      <SavingsCharts data={chartData} includeMeterline={includeMeterline} />

      {/* Threshold-Based Product CTA */}
      <ThresholdCtaBanner report={report} />

      {/* Optional Lead Capture & Email Delivery (no wall before results) */}
      <LeadCaptureCard
        key={reportIdempotencyKey}
        report={report}
        savedShare={savedShare}
        onReportSaved={(info) =>
          setSavedShareByTimestamp((prev) => ({
            ...prev,
            [report.generatedAt]: info,
          }))
        }
      />

      {/* Optional Shareable Public Link (PII-Stripped) */}
      <ShareReportCard
        report={report}
        savedShare={savedShare}
        idempotencyKey={reportIdempotencyKey}
        onReportSaved={(info) =>
          setSavedShareByTimestamp((prev) => ({
            ...prev,
            [report.generatedAt]: info,
          }))
        }
      />

      {/* Per-Workload Recommendations & Top 3 Alternatives */}
      <div className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-lg font-semibold text-slate-950">
            Per-Workload Recommendations ({report.workloadResults.length})
          </h3>
          <span className="text-xs text-slate-500">
            Always verify substitution quality on 50–200 production traces
          </span>
        </div>

        {report.workloadResults.map((item) => (
          <WorkloadResultCard
            key={item.workload.id}
            result={item}
            includeMeterline={includeMeterline}
          />
        ))}
      </div>

      {/* Methodology & Verified Pricing Sources Drawer */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <button
          type="button"
          onClick={() => setShowMethodology((prev) => !prev)}
          aria-expanded={showMethodology}
          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50/70 focus-visible:outline-2 focus-visible:outline-teal-700"
        >
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-4 w-4 text-teal-700" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-slate-950">
                Calculation Methodology &amp; Official Pricing Sources (
                {report.pricingSources.length} models cited)
              </p>
              <p className="text-xs text-slate-500">
                Inspect sequential non-double-counting pipeline order and
                official provider links.
              </p>
            </div>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
              showMethodology ? "rotate-180" : ""
            }`}
            aria-hidden="true"
          />
        </button>

        {showMethodology && (
          <div className="space-y-5 border-t border-slate-200 px-5 py-5 text-xs text-slate-700">
            <div>
              <h4 className="text-sm font-semibold text-slate-950">
                Sequential Lever Order (Anti-Double-Counting)
              </h4>
              <ol className="mt-2 space-y-1.5 pl-4 leading-relaxed">
                {report.leverOrder.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-slate-950">
                Referenced Provider Pricing Documentation
              </h4>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-4 font-medium">Provider</th>
                      <th className="py-2 pr-4 font-medium">Model</th>
                      <th className="py-2 pr-4 font-medium">Verified Date</th>
                      <th className="py-2 font-medium">Official Source</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.pricingSources.map((src) => (
                      <tr
                        key={src.modelId}
                        className="border-b border-slate-100"
                      >
                        <td className="py-2 pr-4 font-medium text-slate-900">
                          {src.providerLabel}
                        </td>
                        <td className="py-2 pr-4 font-mono text-[11px]">
                          {src.modelDisplayName} ({src.modelId})
                        </td>
                        <td className="py-2 pr-4">{src.checkedAt}</td>
                        <td className="py-2">
                          <a
                            href={src.officialPricingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-teal-700 hover:underline"
                          >
                            <span>Official pricing</span>
                            <ExternalLink
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </section>
    </section>
  );
}
