import { CheckCircle2, Layers, Sparkles } from "lucide-react";

const SAMPLE_LEVERS = [
  {
    label: "Model downgrade (task-matched tier)",
    amount: "-$1,283/mo",
    widthClass: "w-[88%]",
    colorClass: "bg-teal-700",
  },
  {
    label: "Prompt caching (50% shared system prefix)",
    amount: "-$76/mo",
    widthClass: "w-[14%]",
    colorClass: "bg-teal-500",
  },
  {
    label: "Meterline committed capacity (20% off)",
    amount: "-$50.50/mo",
    widthClass: "w-[10%]",
    colorClass: "bg-slate-800",
  },
  {
    label: "Batch processing (nightly tagging)",
    amount: "-$8.50/mo",
    widthClass: "w-[5%]",
    colorClass: "bg-emerald-500",
  },
] as const;

export function SampleReportPreview() {
  return (
    <aside
      aria-label="Illustrative sample optimization report preview"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-2 w-2 rounded-full bg-teal-600" />
          <span className="text-xs font-semibold tracking-wide text-slate-700 uppercase">
            Sample Optimization Preview
          </span>
        </div>
        <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
          Illustrative sample data
        </span>
      </div>

      {/* Headline Spend Comparison */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
          <p className="text-xs text-slate-500">Current spend</p>
          <p className="mt-1 text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
            $1,620
            <span className="text-xs font-normal text-slate-500">/mo</span>
          </p>
        </div>
        <div className="rounded-xl border border-teal-200/80 bg-teal-50/50 p-3">
          <p className="text-xs text-teal-800">Optimised spend</p>
          <p className="mt-1 text-lg font-semibold tracking-tight text-teal-900 sm:text-xl">
            $202
            <span className="text-xs font-normal text-teal-700">/mo</span>
          </p>
        </div>
        <div className="col-span-2 rounded-xl border border-slate-200 bg-slate-900 p-3 text-white sm:col-span-1">
          <p className="text-xs text-slate-300">Sample annual delta</p>
          <p className="mt-1 text-lg font-semibold tracking-tight text-white sm:text-xl">
            $17,016
            <span className="text-xs font-normal text-slate-300">/yr</span>
          </p>
        </div>
      </div>

      {/* Synthetic Line Items */}
      <div className="mt-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 px-3.5 py-2.5 text-xs sm:flex-nowrap sm:gap-3">
          <div className="min-w-0">
            <p className="font-medium text-slate-900">
              Support chat (40k req/mo)
            </p>
            <p className="mt-0.5 break-words font-mono text-[11px] text-slate-500">
              gpt-6.3-astra &rarr; gpt-6.2-sol + caching
            </p>
          </div>
          <span className="shrink-0 font-mono font-semibold text-teal-700">
            $1,280 &rarr; $244
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 px-3.5 py-2.5 text-xs sm:flex-nowrap sm:gap-3">
          <div className="min-w-0">
            <p className="font-medium text-slate-900">
              Nightly ticket tagging (200k req/mo)
            </p>
            <p className="mt-0.5 break-words font-mono text-[11px] text-slate-500">
              claude-sonnet-5-5 &rarr; claude-haiku-5-5 + batch
            </p>
          </div>
          <span className="shrink-0 font-mono font-semibold text-teal-700">
            $340 &rarr; $8.50
          </span>
        </div>
      </div>

      {/* Lever Contribution Bars */}
      <div className="mt-4 border-t border-slate-100 pt-4">
        <div className="mb-2.5 flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
            <Layers className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            Non-double-counted lever attribution
          </span>
          <span className="text-[11px] text-slate-500">Ordered math</span>
        </div>

        <div className="space-y-2">
          {SAMPLE_LEVERS.map((lever) => (
            <div key={lever.label} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="truncate text-slate-600">{lever.label}</span>
                <span className="shrink-0 font-mono font-medium text-slate-900">
                  {lever.amount}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${lever.colorClass} ${lever.widthClass}`}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-500">
        <CheckCircle2
          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700"
          aria-hidden="true"
        />
        <span>
          Synthetic workload calculated from verified 2026-12-18 provider rate
          cards. Not verified customer results.
        </span>
      </div>
      <div className="sr-only">
        <Sparkles aria-hidden="true" />
      </div>
    </aside>
  );
}
