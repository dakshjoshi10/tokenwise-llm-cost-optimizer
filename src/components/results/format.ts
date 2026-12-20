import { TASK_CATEGORY_OPTIONS } from "@/lib/validation/workload";
import type { TaskCategory } from "@/types/workload";

export function formatUsd(amount: number): string {
  if (!Number.isFinite(amount)) return "$0.00";
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString("en-US", {
    minimumFractionDigits: abs >= 100 ? 0 : 2,
    maximumFractionDigits: abs >= 100 ? 0 : 2,
  });
  return amount < 0 ? `-$${formatted}` : `$${formatted}`;
}

export function formatUsdExact(amount: number): string {
  if (!Number.isFinite(amount)) return "$0.00";
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatPercent(pct: number): string {
  if (!Number.isFinite(pct)) return "0.0%";
  return `${pct.toFixed(1)}%`;
}

export function getTaskLabel(taskCategory: TaskCategory): string {
  return (
    TASK_CATEGORY_OPTIONS.find((opt) => opt.value === taskCategory)?.label ??
    taskCategory
  );
}
