"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ExternalLink,
} from "lucide-react";
import { getQualityTierLabel } from "@/lib/optimization/model-tiers";
import type { WorkloadOptimizationResult } from "@/lib/optimization/types";
import {
  formatPercent,
  formatUsdExact,
  getTaskLabel,
} from "@/components/results/format";

interface WorkloadResultCardProps {
  result: WorkloadOptimizationResult;
  includeMeterline: boolean;
}

export function WorkloadResultCard({
  result,
  includeMeterline,
}: WorkloadResultCardProps) {
  const [showAlternatives, setShowAlternatives] = useState(true);
  const [showDetails, setShowDetails] = useState(false);

  const displayedOptimized = includeMeterline
    ? result.spendWithMeterlineUsd
    : result.optimizedMonthlyUsd;
  const displayedSavings = includeMeterline
    ? result.monthlySavingsWithMeterlineUsd
    : result.monthlySavingsUsd;
  const displayedAnnual = includeMeterline
    ? result.annualSavingsWithMeterlineUsd
    : result.annualSavingsUsd;

  return (
    <article
      aria-label={`Optimization breakdown for ${result.workload.name}`}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      {/* Card Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold text-slate-950">
              {result.workload.name}
            </h3>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600">
              {getTaskLabel(result.workload.taskCategory)}
            </span>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600">
              {result.workload.monthlyRequests.toLocaleString("en-US")} reqs/mo
            </span>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-sm">
            <span className="rounded-md bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
              {result.currentModel.displayName} (
              {formatUsdExact(result.baselineMonthlyUsd)}/mo)
            </span>
            <ArrowRight
              className="h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <span className="rounded-md bg-teal-50 px-2.5 py-1 font-semibold text-teal-900">
              {result.recommendedModel.displayName} (
              {formatUsdExact(displayedOptimized)}/mo)
            </span>
          </div>

          <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
            {result.recommendationSummary}
          </p>
        </div>

        <div className="shrink-0 rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-left sm:text-right">
          <p className="text-xs font-medium text-teal-900">
            Estimated monthly savings
          </p>
          <p className="mt-0.5 text-2xl font-semibold tracking-tight text-teal-950 tabular-nums">
            {formatUsdExact(displayedSavings)}
          </p>
          <p className="text-xs text-teal-800 tabular-nums">
            {formatUsdExact(displayedAnnual)}/yr ·{" "}
            {formatPercent(
              result.baselineMonthlyUsd > 0
                ? (displayedSavings / result.baselineMonthlyUsd) * 100
                : 0,
            )}
          </p>
        </div>
      </div>

      {/* Sequential Non-Double-Counted Cost Attribution Bar */}
      <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
        <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2">
          <p className="text-[11px] font-medium text-slate-500">1. Baseline</p>
          <p className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
            {formatUsdExact(result.baselineMonthlyUsd)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2">
          <p className="text-[11px] font-medium text-slate-500">
            2. Model switch
          </p>
          <p className="mt-0.5 text-sm font-semibold text-teal-800 tabular-nums">
            -{formatUsdExact(result.levers.downgradeSavingsUsd)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2">
          <p className="text-[11px] font-medium text-slate-500">
            3. Prompt cache
          </p>
          <p className="mt-0.5 text-sm font-semibold text-teal-800 tabular-nums">
            -{formatUsdExact(result.levers.cachingSavingsUsd)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2">
          <p className="text-[11px] font-medium text-slate-500">4. Batch API</p>
          <p className="mt-0.5 text-sm font-semibold text-teal-800 tabular-nums">
            -{formatUsdExact(result.levers.batchSavingsUsd)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2">
          <p className="text-[11px] font-medium text-slate-500">5. Routing</p>
          <p className="mt-0.5 text-sm font-semibold text-teal-800 tabular-nums">
            -{formatUsdExact(result.levers.routingSavingsUsd)}
          </p>
        </div>
        <div className="rounded-xl border border-teal-200 bg-teal-50/60 px-3 py-2">
          <p className="text-[11px] font-medium text-teal-900">
            {includeMeterline ? "With Meterline (-20%)" : "Optimized Spend"}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-slate-950 tabular-nums">
            {formatUsdExact(displayedOptimized)}
          </p>
        </div>
      </div>

      {/* Warnings & Limitations */}
      {result.warnings.length > 0 && (
        <div className="mt-4 space-y-1.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950">
          {result.warnings.map((w, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <AlertTriangle
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      {/* Top 3 Eligible Alternatives */}
      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowAlternatives((p) => !p)}
            aria-expanded={showAlternatives}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-teal-700"
          >
            <span>
              Top Eligible Model Options ({result.topAlternatives.length})
            </span>
            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                showAlternatives ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => setShowDetails((p) => !p)}
            aria-expanded={showDetails}
            className="text-xs font-medium text-teal-700 hover:underline focus-visible:outline-2 focus-visible:outline-teal-700"
          >
            {showDetails
              ? "Hide assumptions & caveats"
              : "Show assumptions & caveats"}
          </button>
        </div>

        {showAlternatives && (
          <div className="mt-3">
            {result.topAlternatives.length === 0 ? (
              <p className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                No cheaper verified alternative meets your{" "}
                {getQualityTierLabel(
                  result.recommendedModel.tierForTask,
                ).toLowerCase()}{" "}
                and context-window constraints on this workload.
              </p>
            ) : (
              <div className="grid gap-3 md:grid-cols-3">
                {result.topAlternatives.map((alt, i) => (
                  <div
                    key={alt.modelId}
                    className={`flex min-w-0 flex-col justify-between rounded-xl border p-4 ${
                      alt.modelId === result.recommendedModel.id
                        ? "border-teal-300 bg-teal-50/40"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                            Option {i + 1} · {alt.providerLabel}
                          </span>
                          <h4 className="mt-0.5 text-sm font-semibold text-slate-950">
                            {alt.displayName}
                          </h4>
                          <p className="truncate font-mono text-[11px] text-slate-500">
                            {alt.modelId}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            alt.evidenceType === "benchmark"
                              ? "bg-emerald-50 text-emerald-800"
                              : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {alt.aaIntelligenceIndex !== null
                            ? `AA ${alt.aaIntelligenceIndex}`
                            : "Provisional [D]"}
                        </span>
                      </div>

                      <div className="mt-3 flex items-baseline justify-between border-y border-slate-100 py-2">
                        <span className="text-base font-semibold text-slate-950">
                          {formatUsdExact(alt.estimatedMonthlyUsd)}/mo
                        </span>
                        <span className="text-xs font-semibold text-teal-800">
                          Save {formatUsdExact(alt.estimatedMonthlySavingsUsd)}
                        </span>
                      </div>

                      <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                        <strong className="font-semibold text-slate-800">
                          Trade-off:
                        </strong>{" "}
                        {alt.tradeoffNote}
                      </p>
                    </div>

                    <div className="mt-3 flex min-w-0 items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                      <span className="min-w-0 flex-1 truncate">{alt.limitations}</span>
                      <a
                        href={alt.officialPricingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 font-medium text-teal-700 hover:underline"
                      >
                        <span>Docs</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {showDetails && (
          <div className="mt-4 grid gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-700 sm:grid-cols-2">
            <div>
              <p className="font-semibold text-slate-900">
                Quality Considerations &amp; Routing
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 leading-relaxed">
                {result.qualityConsiderations.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
                <li>{result.routing.reason}</li>
              </ul>
            </div>

            <div>
              <p className="font-semibold text-slate-900">
                Assumptions &amp; Unsupported Levers
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 leading-relaxed">
                {result.assumptionsUsed.map((a, idx) => (
                  <li key={idx}>{a}</li>
                ))}
                {result.unsupportedMechanisms.map((u, idx) => (
                  <li key={idx} className="text-slate-600">
                    Unsupported: {u}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
