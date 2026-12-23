"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Layers, Sparkles } from "lucide-react";
import { LANDING_SCENARIO_PRESETS } from "@/config/scenarios";
import { calculateOptimizationReport } from "@/lib/optimization";
import { formatPercent, formatUsdExact } from "@/components/results/format";

const DEFAULT_PRESET = LANDING_SCENARIO_PRESETS[0]!;

export function InteractiveScenarioDemo() {
  const [selectedId, setSelectedId] = useState<string>(DEFAULT_PRESET.id);
  const [includeMeterline, setIncludeMeterline] = useState(false);

  const activePreset =
    LANDING_SCENARIO_PRESETS.find((p) => p.id === selectedId) ??
    DEFAULT_PRESET;

  const report = useMemo(
    () => calculateOptimizationReport([activePreset.workload]),
    [activePreset],
  );
  const line = report.workloadResults[0];

  const optimizedSpend = includeMeterline
    ? report.meterlineScenario.spendWithMeterlineUsd
    : report.optimizedMonthlyUsd;
  const monthlySaved = includeMeterline
    ? report.meterlineScenario.monthlySavingsWithMeterlineUsd
    : report.monthlySavingsUsd;
  const annualSaved = includeMeterline
    ? report.meterlineScenario.annualSavingsWithMeterlineUsd
    : report.annualSavingsUsd;
  const savedPct = includeMeterline
    ? report.meterlineScenario.savingsPercentWithMeterline
    : report.savingsPercent;

  return (
    <section
      aria-labelledby="interactive-demo-heading"
      className="border-b border-slate-200/80 bg-white py-14 sm:py-16"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold tracking-wider text-teal-700 uppercase">
              Interactive Deterministic Preview
            </p>
            <h2
              id="interactive-demo-heading"
              className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl"
            >
              Inspect real engine math across four common LLM workloads
            </h2>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-slate-500">
            Zero LLM calls used here: switching scenarios runs our live TypeScript
            pricing engine directly against verified 2026-12-18 provider rate cards.
          </p>
        </div>

        {/* Scenario Selector Tabs + Commercial Scenario Toggle */}
        <div className="mt-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div
            role="tablist"
            aria-label="Predefined example workloads"
            className="flex flex-wrap gap-2"
          >
            {LANDING_SCENARIO_PRESETS.map((preset) => {
              const active = preset.id === activePreset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedId(preset.id)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-teal-700 ${
                    active
                      ? "bg-[#080F1E] text-white shadow-xs"
                      : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-pressed={includeMeterline}
            onClick={() => setIncludeMeterline((prev) => !prev)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-teal-700 ${
              includeMeterline
                ? "border-teal-700 bg-teal-50 text-teal-900"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Layers className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            <span>
              {includeMeterline
                ? "Showing + Assumed 20% Meterline"
                : "Include Assumed 20% Meterline"}
            </span>
          </button>
        </div>

        {/* Deterministic Result Showcase Card */}
        <div className="mt-5 grid gap-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 sm:p-6 lg:grid-cols-12">
          <div className="flex flex-col justify-between space-y-4 lg:col-span-5">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-900">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span>Example workload · {activePreset.shortTitle}</span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">
                {activePreset.summary}
              </p>
              {line && (
                <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3.5 text-xs">
                  <p className="font-semibold text-slate-900">
                    Recommended change:{" "}
                    <span className="font-mono text-teal-800">
                      {line.currentModel.displayName} &rarr;{" "}
                      {line.recommendedModel.displayName}
                    </span>
                  </p>
                  <p className="mt-1.5 leading-relaxed text-slate-600">
                    {line.recommendationSummary}
                  </p>
                </div>
              )}
            </div>

            <Link
              href={`/optimizer?preset=${activePreset.id}`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-teal-700 sm:w-fit"
            >
              <span>Customize this scenario in calculator</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="space-y-4 lg:col-span-7">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">
                  Current spend
                </p>
                <p className="mt-1 text-xl font-semibold text-slate-950 tabular-nums">
                  {formatUsdExact(report.baselineMonthlyUsd)}
                  <span className="text-xs font-normal text-slate-500">/mo</span>
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">
                  {includeMeterline ? "With Meterline (-20%)" : "Optimized spend"}
                </p>
                <p className="mt-1 text-xl font-semibold text-teal-900 tabular-nums">
                  {formatUsdExact(optimizedSpend)}
                  <span className="text-xs font-normal text-slate-500">/mo</span>
                </p>
              </div>

              <div className="rounded-xl bg-[#080F1E] p-4 text-white">
                <p className="text-xs font-medium text-slate-300">
                  Estimated savings ({formatPercent(savedPct)})
                </p>
                <p className="mt-1 text-xl font-semibold text-[#34D399] tabular-nums">
                  {formatUsdExact(monthlySaved)}
                  <span className="text-xs font-normal text-slate-300">/mo</span>
                </p>
                <p className="mt-0.5 text-[11px] text-slate-300 tabular-nums">
                  {formatUsdExact(annualSaved)}/year estimated
                </p>
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs">
                <p className="text-[11px] text-slate-500">Model sizing</p>
                <p className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                  -{formatUsdExact(report.levers.downgradeSavingsUsd)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs">
                <p className="text-[11px] text-slate-500">Prompt cache</p>
                <p className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                  -{formatUsdExact(report.levers.cachingSavingsUsd)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs">
                <p className="text-[11px] text-slate-500">Batch API</p>
                <p className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                  -{formatUsdExact(report.levers.batchSavingsUsd)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs">
                <p className="text-[11px] text-slate-500">Smart routing</p>
                <p className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                  -{formatUsdExact(report.levers.routingSavingsUsd)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
