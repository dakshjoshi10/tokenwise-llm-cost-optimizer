import {
  ArrowDownUp,
  Clock,
  Cpu,
  DatabaseZap,
  Percent,
} from "lucide-react";
import { OPTIMIZATION_MECHANISMS } from "@/config/landing";

const LEVER_ICONS = [
  Cpu,
  DatabaseZap,
  Clock,
  ArrowDownUp,
  Percent,
] as const;

export function OptimizationLeversSection() {
  return (
    <section
      aria-labelledby="levers-heading"
      className="border-b border-slate-200/80 bg-white py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl space-y-2.5">
          <p className="text-xs font-semibold tracking-wider text-teal-700 uppercase">
            Five Optimization Levers
          </p>
          <h2
            id="levers-heading"
            className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl"
          >
            Ordered calculations that never double-count savings
          </h2>
          <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
            Levers interact. Caching discounts on a model you replace only
            count at the replacement model&apos;s rate—and providers that do not
            stack batch and caching are modeled accordingly.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {OPTIMIZATION_MECHANISMS.map((lever, idx) => {
            const Icon = LEVER_ICONS[idx] ?? Cpu;
            return (
              <div
                key={lever.title}
                className="rounded-2xl border border-slate-200 bg-slate-50/40 p-5"
              >
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-teal-700">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h3 className="text-base font-semibold text-slate-950">
                    {lever.title}
                  </h3>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  {lever.description}
                </p>
                <p className="mt-3 text-xs font-medium text-teal-800">
                  {lever.detail}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
