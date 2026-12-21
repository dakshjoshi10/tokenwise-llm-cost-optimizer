"use client";

import { useSyncExternalStore } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { LeverAttribution } from "@/lib/optimization/types";
import { formatUsdExact } from "@/components/results/format";

export interface ChartableReport {
  levers: LeverAttribution;
  monthlySavingsUsd: number;
  meterlineScenario: {
    meterlineMonthlyDiscountUsd: number;
    monthlySavingsWithMeterlineUsd: number;
  };
  workloadItems: Array<{
    id: string;
    name: string;
    baselineMonthlyUsd: number;
    optimizedMonthlyUsd: number;
    spendWithMeterlineUsd: number;
  }>;
}

interface SavingsChartsProps {
  data: ChartableReport;
  includeMeterline: boolean;
}

const subscribeNoop = () => () => {};

export function SavingsCharts({
  data,
  includeMeterline,
}: SavingsChartsProps) {
  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );

  const leverData = [
    {
      name: "Model downgrade",
      savings: Number(data.levers.downgradeSavingsUsd.toFixed(2)),
      fill: "#0f766e",
    },
    {
      name: "Prompt caching",
      savings: Number(data.levers.cachingSavingsUsd.toFixed(2)),
      fill: "#0d9488",
    },
    {
      name: "Batch processing",
      savings: Number(data.levers.batchSavingsUsd.toFixed(2)),
      fill: "#14b8a6",
    },
    {
      name: "Intelligent routing",
      savings: Number(data.levers.routingSavingsUsd.toFixed(2)),
      fill: "#334155",
    },
  ];

  if (includeMeterline) {
    leverData.push({
      name: "Meterline (20% assumed)",
      savings: Number(
        data.meterlineScenario.meterlineMonthlyDiscountUsd.toFixed(2),
      ),
      fill: "#0f172a",
    });
  }

  const comparisonData = data.workloadItems.map((item) => ({
    name: item.name.length > 22 ? `${item.name.slice(0, 20)}...` : item.name,
    Current: Number(item.baselineMonthlyUsd.toFixed(2)),
    Optimized: Number(
      (includeMeterline
        ? item.spendWithMeterlineUsd
        : item.optimizedMonthlyUsd
      ).toFixed(2),
    ),
  }));

  const totalDisplayedSavings = includeMeterline
    ? data.meterlineScenario.monthlySavingsWithMeterlineUsd
    : data.monthlySavingsUsd;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Chart 1: Current vs Optimized Spend */}
      <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-950">
            Current vs. Optimized Spend by Workload
          </h3>
          <span className="text-xs text-slate-500">Monthly USD</span>
        </div>

        <div
          className="mt-4 h-[250px] w-full min-w-0"
          aria-label="Bar chart comparing current monthly expenditure against optimized expenditure per workload"
        >
          {mounted && comparisonData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart
                data={comparisonData}
                layout="vertical"
                margin={{ top: 8, right: 16, left: 8, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  type="number"
                  domain={[0, "auto"]}
                  tick={{ fill: "#475569", fontSize: 11 }}
                  tickFormatter={(val: number) => `$${val}`}
                />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={118}
                  tick={{ fill: "#0f172a", fontSize: 11 }}
                />
                <Tooltip
                  formatter={(value) => formatUsdExact(Number(value ?? 0))}
                  contentStyle={{
                    borderRadius: "8px",
                    borderColor: "#cbd5e1",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="Current" fill="#94a3b8" radius={[0, 4, 4, 0]} />
                <Bar
                  dataKey="Optimized"
                  fill="#0f766e"
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500">
              Loading comparison visualization...
            </div>
          )}
        </div>

        <div className="mt-4 overflow-x-auto border-t border-slate-100 pt-3">
          <table className="w-full text-left text-xs text-slate-600">
            <thead>
              <tr className="border-b border-slate-100 text-slate-500">
                <th className="py-1.5 font-medium">Workload</th>
                <th className="py-1.5 text-right font-medium">Current</th>
                <th className="py-1.5 text-right font-medium">Optimized</th>
              </tr>
            </thead>
            <tbody>
              {data.workloadItems.map((w) => (
                <tr key={w.id} className="border-b border-slate-50">
                  <td className="py-1.5 font-medium text-slate-800">{w.name}</td>
                  <td className="py-1.5 text-right">
                    {formatUsdExact(w.baselineMonthlyUsd)}
                  </td>
                  <td className="py-1.5 text-right font-semibold text-teal-800">
                    {formatUsdExact(
                      includeMeterline
                        ? w.spendWithMeterlineUsd
                        : w.optimizedMonthlyUsd,
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Chart 2: Savings Attribution by Mechanism */}
      <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-950">
            Sequential Savings by Mechanism
          </h3>
          <span className="text-xs text-slate-500">
            Total: {formatUsdExact(totalDisplayedSavings)}/mo
          </span>
        </div>

        {totalDisplayedSavings <= 0.01 ? (
          <div className="mt-4 flex h-[250px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
            <p className="text-sm font-semibold text-slate-900">
              $0.00 optimization delta detected
            </p>
            <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-600">
              Under your chosen quality constraint, caching share, and batch
              eligibility, no cheaper configuration outperformed your current
              models.
            </p>
          </div>
        ) : (
          <div
            className="mt-4 h-[250px] w-full min-w-0"
            aria-label="Horizontal bar chart breaking down monthly savings across non-overlapping optimization levers"
          >
            {mounted ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart
                  data={leverData}
                  layout="vertical"
                  margin={{ top: 8, right: 16, left: 8, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    type="number"
                    domain={[0, "auto"]}
                    tick={{ fill: "#475569", fontSize: 11 }}
                    tickFormatter={(val: number) => `$${val}`}
                  />
                  <YAxis
                    dataKey="name"
                    type="category"
                    width={130}
                    tick={{ fill: "#0f172a", fontSize: 11 }}
                  />
                  <Tooltip
                    formatter={(value) => formatUsdExact(Number(value ?? 0))}
                    contentStyle={{
                      borderRadius: "8px",
                      borderColor: "#cbd5e1",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="savings" radius={[0, 4, 4, 0]}>
                    {leverData.map((entry) => (
                      <Cell key={entry.name} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500">
                Loading savings breakdown...
              </div>
            )}
          </div>
        )}

        <div className="mt-4 overflow-x-auto border-t border-slate-100 pt-3">
          <table className="w-full text-left text-xs text-slate-600">
            <thead>
              <tr className="border-b border-slate-100 text-slate-500">
                <th className="py-1.5 font-medium">Mechanism (in order)</th>
                <th className="py-1.5 text-right font-medium">Monthly saved</th>
              </tr>
            </thead>
            <tbody>
              {leverData.map((row) => (
                <tr key={row.name} className="border-b border-slate-50">
                  <td className="py-1.5 font-medium text-slate-800">
                    {row.name}
                  </td>
                  <td className="py-1.5 text-right font-semibold text-slate-900">
                    {formatUsdExact(row.savings)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
