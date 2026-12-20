"use client";

import { useState } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import type { UseFormRegister, FieldErrors } from "react-hook-form";
import type { OptimizerWorkspaceInput } from "@/lib/validation/workload";

interface AdvancedAssumptionsPanelProps {
  register: UseFormRegister<OptimizerWorkspaceInput>;
  errors: FieldErrors<OptimizerWorkspaceInput>["assumptions"];
  onResetDefaults: () => void;
}

export function AdvancedAssumptionsPanel({
  register,
  errors,
  onResetDefaults,
}: AdvancedAssumptionsPanelProps) {
  const [open, setOpen] = useState(false);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50/70 focus-visible:outline-2 focus-visible:outline-teal-700"
      >
        <div className="flex items-center gap-2.5">
          <SlidersHorizontal
            className="h-4 w-4 text-teal-700"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-semibold text-slate-950">
              Advanced Caching &amp; Routing Assumptions
            </p>
            <p className="text-xs text-slate-500">
              Optional tuning for cache hit rate, intelligent routing split, and
              DeepSeek off-peak windows.
            </p>
          </div>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="border-t border-slate-200 px-5 py-5">
          <div className="grid gap-5 sm:grid-cols-3">
            <div>
              <label
                htmlFor="assumptions-cache-hit"
                className="block text-xs font-semibold text-slate-800"
              >
                Effective cache hit rate (%)
              </label>
              <input
                id="assumptions-cache-hit"
                type="number"
                min={0}
                max={100}
                step={1}
                {...register("assumptions.cacheHitRatePercent", {
                  valueAsNumber: true,
                })}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Repeated prefixes do not hit 100% due to TTL expiry &amp;
                routing cold starts. Default: 75%.
              </p>
              {errors?.cacheHitRatePercent && (
                <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
                  {errors.cacheHitRatePercent.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="assumptions-routing-split"
                className="block text-xs font-semibold text-slate-800"
              >
                Assumed routing split (%)
              </label>
              <input
                id="assumptions-routing-split"
                type="number"
                min={0}
                max={50}
                step={5}
                {...register("assumptions.routingSplitPercent", {
                  valueAsNumber: true,
                })}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Applied only on &ldquo;Good enough is fine&rdquo; workloads to
                route routine prompts to Tier 3 (0–50%). Default: 25%.
              </p>
              {errors?.routingSplitPercent && (
                <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
                  {errors.routingSplitPercent.message}
                </p>
              )}
            </div>

            <div className="flex flex-col justify-between">
              <div>
                <span className="block text-xs font-semibold text-slate-800">
                  DeepSeek UTC off-peak schedule
                </span>
                <label className="mt-2 flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    {...register("assumptions.useDeepSeekOffPeak")}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                  />
                  <span className="text-xs leading-relaxed text-slate-600">
                    Assume Mon–Fri 01:00–04:00 &amp; 06:00–10:00 UTC off-peak
                    rates (50% lower). Standard peak rates used by default.
                  </span>
                </label>
              </div>

              <div className="mt-3">
                <button
                  type="button"
                  onClick={onResetDefaults}
                  className="text-xs font-medium text-teal-700 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-teal-700"
                >
                  Reset assumptions to defaults
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
