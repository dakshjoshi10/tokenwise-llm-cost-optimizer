"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";
import type { SanitizedPublicReport } from "@/lib/reports/sanitize";
import {
  formatPercent,
  formatUsdExact,
  getTaskLabel,
} from "@/components/results/format";
import type { ChartableReport } from "@/components/results/SavingsCharts";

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

interface PublicReportViewProps {
  report: SanitizedPublicReport;
}

export function PublicReportView({ report }: PublicReportViewProps) {
  const [includeMeterline, setIncludeMeterline] = useState(false);
  const [showMethodology, setShowMethodology] = useState(false);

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

  const chartData: ChartableReport = {
    levers: report.levers,
    monthlySavingsUsd: report.monthlySavingsUsd,
    meterlineScenario: report.meterlineScenario,
    workloadItems: report.workloads.map((w, i) => ({
      id: `pub-${i}`,
      name: w.label,
      baselineMonthlyUsd: w.baselineMonthlyUsd,
      optimizedMonthlyUsd: w.optimizedMonthlyUsd,
      spendWithMeterlineUsd: w.spendWithMeterlineUsd,
    })),
  };

  const formattedCreatedDate = new Date(report.createdAt).toLocaleDateString(
    "en-US",
    { year: "numeric", month: "short", day: "numeric" },
  );

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:flex-row lg:items-center sm:p-6">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Sanitized Shared Snapshot · Generated {formattedCreatedDate}
            </span>
          </div>
          <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
            TokenWise LLM Optimization Report
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Pricing catalog v{report.pricingCatalogVersion} (verified{" "}
            {report.pricingVerifiedDate}). Personal identifiers and custom
            workload titles are stripped from shared views.
          </p>
        </div>

        <Link
          href="/optimizer"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-teal-700"
        >
          <span>Calculate your own savings</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {/* Optional Meterline Toggle */}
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

      {/* 5 Headline KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">
            Current monthly spend
          </p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-950 tabular-nums">
            {formatUsdExact(report.baselineMonthlyUsd)}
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
        </div>

        <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-5 shadow-xs">
          <p className="text-xs font-semibold text-teal-900">Monthly savings</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-teal-950 tabular-nums">
            {formatUsdExact(displayedMonthlySavingsUsd)}
          </p>
        </div>

        <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-5 shadow-xs">
          <p className="text-xs font-semibold text-teal-900">Annual savings</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-teal-950">
            {formatUsdExact(displayedAnnualSavingsUsd)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Spend reduction</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-950">
            {formatPercent(displayedSavingsPercent)}
          </p>
        </div>
      </div>

      {/* Charts */}
      <SavingsCharts data={chartData} includeMeterline={includeMeterline} />

      {/* Sanitized Per-Workload Breakdown */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-950">
          Workload Breakdown ({report.workloads.length})
        </h2>

        {report.workloads.map((w, idx) => (
          <article
            key={idx}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
          >
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-start">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold text-slate-950">
                    {w.label}
                  </h3>
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                    {getTaskLabel(w.taskCategory)}
                  </span>
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                    {w.monthlyRequests.toLocaleString("en-US")} reqs/mo (
                    {w.avgInputTokens.toLocaleString("en-US")} in /{" "}
                    {w.avgOutputTokens.toLocaleString("en-US")} out)
                  </span>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-sm">
                  <span className="rounded-md bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
                    {w.currentModelDisplayName} (
                    {formatUsdExact(w.baselineMonthlyUsd)}/mo)
                  </span>
                  <ArrowRight
                    className="h-4 w-4 text-slate-400"
                    aria-hidden="true"
                  />
                  <span className="rounded-md bg-teal-50 px-2.5 py-1 font-semibold text-teal-900">
                    {w.recommendedModelDisplayName} (
                    {formatUsdExact(
                      includeMeterline
                        ? w.spendWithMeterlineUsd
                        : w.optimizedMonthlyUsd,
                    )}
                    /mo)
                  </span>
                </div>

                <p className="mt-2 text-sm text-slate-600">
                  {w.recommendationSummary}
                </p>
              </div>

              <div className="shrink-0 rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-2.5 text-left sm:text-right">
                <p className="text-xs font-medium text-teal-900">
                  Estimated monthly saved
                </p>
                <p className="text-xl font-semibold text-teal-950">
                  {formatUsdExact(
                    includeMeterline
                      ? w.monthlySavingsWithMeterlineUsd
                      : w.monthlySavingsUsd,
                  )}
                </p>
              </div>
            </div>

            {w.topAlternatives.length > 0 && (
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                {w.topAlternatives.map((alt, altIdx) => (
                  <div
                    key={alt.modelId}
                    className="rounded-xl border border-slate-200 bg-slate-50/40 p-3.5 text-xs"
                  >
                    <p className="font-semibold text-slate-900">
                      Option {altIdx + 1}: {alt.displayName}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500">
                      {alt.providerLabel} · {alt.modelId}
                    </p>
                    <p className="mt-2 font-semibold text-teal-800">
                      {formatUsdExact(alt.estimatedMonthlyUsd)}/mo (Save{" "}
                      {formatUsdExact(alt.estimatedMonthlySavingsUsd)})
                    </p>
                    <p className="mt-1.5 leading-relaxed text-slate-600">
                      {alt.tradeoffNote}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>

      {/* Methodology & Official Sources Drawer */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <button
          type="button"
          onClick={() => setShowMethodology((p) => !p)}
          aria-expanded={showMethodology}
          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-slate-50/70"
        >
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-4 w-4 text-teal-700" aria-hidden="true" />
            <span className="text-sm font-semibold text-slate-950">
              Calculation Methodology &amp; Official Pricing Sources (
              {report.pricingSources.length} models cited)
            </span>
          </div>
          <ChevronDown
            className={`h-4 w-4 text-slate-500 transition-transform ${
              showMethodology ? "rotate-180" : ""
            }`}
            aria-hidden="true"
          />
        </button>

        {showMethodology && (
          <div className="space-y-4 border-t border-slate-200 px-5 py-5 text-xs text-slate-700">
            <ol className="space-y-1.5 pl-4 leading-relaxed">
              {report.leverOrder.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
            <div className="flex flex-wrap gap-3 pt-2">
              {report.pricingSources.map((src) => (
                <a
                  key={src.modelId}
                  href={src.officialPricingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium text-teal-700 hover:bg-slate-50"
                >
                  <span>
                    {src.providerLabel}: {src.modelDisplayName} ({src.checkedAt})
                  </span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Bottom CTA */}
      <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-teal-200 bg-slate-950 p-6 text-white sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-semibold">
            Want to benchmark your own production LLM spend?
          </h2>
          <p className="mt-1 text-xs text-slate-300">
            Run deterministic pricing &amp; quality-tier analysis in under 60
            seconds — free with no API keys required.
          </p>
        </div>
        <Link
          href="/optimizer"
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-teal-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-teal-400"
        >
          <span>Run my own analysis</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
