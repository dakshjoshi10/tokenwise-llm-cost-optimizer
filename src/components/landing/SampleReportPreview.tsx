import { CheckCircle2, Layers } from "lucide-react";
import { buildIllustrativeSampleReport } from "@/config/sample-report";

function formatMoney(amount: number): string {
  const hasCents = Math.round(amount * 100) % 100 !== 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  }).format(amount);
}

const LEVER_COLORS: Record<string, string> = {
  downgrade: "bg-teal-700",
  caching: "bg-teal-500",
  meterline: "bg-slate-800",
  batch: "bg-emerald-500",
};

export function SampleReportPreview() {
  const report = buildIllustrativeSampleReport();

  return (
    <aside
      aria-label="Illustrative sample optimization report preview"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-2 w-2 rounded-full bg-teal-600" />
          <span className="text-xs font-semibold tracking-wide text-slate-800 uppercase">
            Sample Optimization Preview
          </span>
        </div>
        <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-900">
          Illustrative sample data
        </span>
      </div>

      {/* Primary Expenditure & Potential Savings Summary */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5">
          <p className="text-xs font-medium text-slate-600">
            Current monthly spend
          </p>
          <p className="mt-1.5 text-xl font-semibold tracking-tight text-slate-950 tabular-nums">
            {formatMoney(report.currentMonthlyUsd)}
            <span className="text-xs font-normal text-slate-600">/mo</span>
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-teal-200 bg-teal-50/60 p-3.5">
          <p className="text-xs font-medium text-teal-900">
            Final spend (incl. Meterline)
          </p>
          <p className="mt-1.5 text-xl font-semibold tracking-tight text-teal-950 tabular-nums">
            {formatMoney(report.finalWithMeterlineMonthlyUsd)}
            <span className="text-xs font-normal text-teal-800">/mo</span>
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-slate-900 bg-slate-900 p-3.5 text-white">
          <p className="text-xs font-medium text-slate-200">
            Potential annual savings
          </p>
          <p className="mt-1.5 text-xl font-semibold tracking-tight text-white tabular-nums">
            {formatMoney(report.potentialAnnualSavingsUsd)}
            <span className="text-xs font-normal text-slate-300">/yr</span>
          </p>
        </div>
      </div>

      {/* Explicit Reconciliation Bridge: Workload Optimization -> Optional Meterline */}
      <div className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5 text-xs text-slate-700">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>
            Optimized workload expenditure (before Meterline):{" "}
            <strong className="font-mono text-slate-950">
              {formatMoney(report.optimizedWorkloadMonthlyUsd)}/mo
            </strong>
          </span>
          <span>
            Total monthly savings:{" "}
            <strong className="font-mono text-teal-800">
              {formatMoney(report.totalMonthlySavingsUsd)}/mo
            </strong>
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-600">
          Assumed optional Meterline committed-capacity discount (20%):{" "}
          <span className="font-mono font-semibold text-slate-900">
            &minus;{formatMoney(report.meterlineOptionalDiscountUsd)}/mo
          </span>{" "}
          (commercial scenario, not guaranteed savings).
        </p>
      </div>

      {/* Derived Synthetic Workload Lines */}
      <div className="mt-3.5 space-y-2">
        {report.lines.map((line) => (
          <div
            key={line.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 px-3.5 py-2.5 text-xs sm:flex-nowrap sm:gap-3"
          >
            <div className="min-w-0">
              <p className="font-medium text-slate-900">
                {line.label} ({line.requestsLabel})
              </p>
              <p className="mt-0.5 break-words font-mono text-xs text-slate-600">
                {line.changeSummary}
              </p>
            </div>
            <span className="shrink-0 font-mono text-xs font-semibold text-teal-800">
              {formatMoney(line.baselineMonthlyUsd)} &rarr;{" "}
              {formatMoney(line.optimizedMonthlyUsd)}
            </span>
          </div>
        ))}
      </div>

      {/* Lever Contribution Bars (Reconciled to Total Monthly Savings) */}
      <div className="mt-4 border-t border-slate-100 pt-3.5">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
            <Layers className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            Non-double-counted lever attribution
          </span>
          <span className="font-mono text-xs text-slate-600">
            Sum = {formatMoney(report.totalMonthlySavingsUsd)}/mo
          </span>
        </div>

        <div className="space-y-2">
          {report.levers.map((lever) => (
            <div key={lever.id} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-700">{lever.label}</span>
                <span className="shrink-0 font-mono font-medium text-slate-950">
                  &minus;{formatMoney(lever.savingsUsd)}/mo
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${LEVER_COLORS[lever.id] ?? "bg-teal-700"}`}
                  style={{
                    width: `${Math.max(lever.shareOfTotalSavingsPct, 2)}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3.5 flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-slate-600">
        <CheckCircle2
          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700"
          aria-hidden="true"
        />
        <span>
          Illustrative sample workload derived from verified 2026-12-18
          OpenAI and Anthropic list prices. Not verified customer results or
          guaranteed savings.
        </span>
      </div>
    </aside>
  );
}
