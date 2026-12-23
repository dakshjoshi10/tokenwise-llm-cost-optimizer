"use client";

import { Copy, Trash2 } from "lucide-react";
import { InfoHint } from "@/components/ui/InfoHint";
import {
  calculateBaseCostComponents,
  resolveEffectiveRates,
} from "@/lib/optimization/baseline";
import type {
  FieldErrors,
  UseFormRegister,
  UseFormSetValue,
  UseFormWatch,
} from "react-hook-form";
import { getEngineModels, getModelById } from "@/lib/pricing/catalog";
import {
  DEFAULT_OPTIMIZATION_ASSUMPTIONS,
  QUALITY_REQUIREMENT_OPTIONS,
  TASK_CATEGORY_OPTIONS,
  type OptimizerWorkspaceInput,
} from "@/lib/validation/workload";
import type { ProviderId } from "@/types/pricing";

const ENGINE_MODELS = getEngineModels();

const PROVIDER_OPTIONS: ReadonlyArray<{ id: ProviderId; label: string }> = [
  { id: "openai", label: "OpenAI" },
  { id: "anthropic", label: "Anthropic" },
  { id: "google", label: "Google Gemini" },
  { id: "mistral", label: "Mistral" },
  { id: "deepseek", label: "DeepSeek" },
  { id: "groq", label: "Groq (Open-Weight)" },
  { id: "together", label: "Together AI (Open-Weight)" },
];

interface WorkloadCardProps {
  index: number;
  totalCount: number;
  register: UseFormRegister<OptimizerWorkspaceInput>;
  watch: UseFormWatch<OptimizerWorkspaceInput>;
  setValue: UseFormSetValue<OptimizerWorkspaceInput>;
  errors: FieldErrors<OptimizerWorkspaceInput>["workloads"];
  onDuplicate: (index: number) => void;
  onRemove: (index: number) => void;
  canDuplicate: boolean;
}

function formatRate(usd: number | null): string {
  if (usd === null) return "N/A";
  return `$${usd < 0.1 ? usd.toFixed(3) : usd.toFixed(2)}`;
}

export function WorkloadCard({
  index,
  totalCount,
  register,
  watch,
  setValue,
  errors,
  onDuplicate,
  onRemove,
  canDuplicate,
}: WorkloadCardProps) {
  const provider = watch(`workloads.${index}.provider`);
  const modelId = watch(`workloads.${index}.modelId`);
  const monthlyRequests = watch(`workloads.${index}.monthlyRequests`);
  const avgInputTokens = watch(`workloads.${index}.avgInputTokens`);
  const avgOutputTokens = watch(`workloads.${index}.avgOutputTokens`);
  const workloadErrors = errors?.[index];

  const availableModels = ENGINE_MODELS.filter((m) => m.provider === provider);
  const selectedModel = getModelById(modelId);

  let liveBaselineUsd: number | null = null;
  if (
    selectedModel &&
    selectedModel.includedInEngine &&
    Number.isFinite(monthlyRequests) &&
    monthlyRequests > 0 &&
    Number.isFinite(avgInputTokens) &&
    avgInputTokens > 0 &&
    Number.isFinite(avgOutputTokens) &&
    avgOutputTokens >= 0
  ) {
    const rates = resolveEffectiveRates(
      selectedModel,
      avgInputTokens,
      DEFAULT_OPTIMIZATION_ASSUMPTIONS,
    );
    if (rates) {
      liveBaselineUsd = calculateBaseCostComponents(
        {
          monthlyRequests,
          avgInputTokens,
          avgOutputTokens,
        },
        rates,
      ).totalUsd;
    }
  }

  const handleProviderChange = (nextProvider: ProviderId) => {
    setValue(`workloads.${index}.provider`, nextProvider, {
      shouldValidate: true,
      shouldDirty: true,
    });
    const firstModel = ENGINE_MODELS.find((m) => m.provider === nextProvider);
    setValue(`workloads.${index}.modelId`, firstModel?.id ?? "", {
      shouldValidate: true,
      shouldDirty: true,
    });
  };

  return (
    <article
      aria-label={`Workload ${index + 1}`}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-slate-900 px-2 text-xs font-semibold text-white">
            {index + 1}
          </span>
          <h2 className="text-base font-semibold text-slate-950">
            {watch(`workloads.${index}.name`)?.trim() || `Workload #${index + 1}`}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!canDuplicate}
            onClick={() => onDuplicate(index)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-teal-700"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Duplicate</span>
          </button>
          <button
            type="button"
            disabled={totalCount <= 1}
            onClick={() => onRemove(index)}
            aria-label={`Remove workload ${index + 1}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-teal-700"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Remove</span>
          </button>
        </div>
      </div>

      {/* Row 1: Identity, Provider & Model */}
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor={`wl-name-${index}`}
            className="block text-xs font-semibold text-slate-800"
          >
            Workload name
          </label>
          <input
            id={`wl-name-${index}`}
            type="text"
            maxLength={80}
            placeholder="e.g., Customer Support Chatbot"
            {...register(`workloads.${index}.name`)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
          />
          {workloadErrors?.name && (
            <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
              {workloadErrors.name.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`wl-provider-${index}`}
            className="block text-xs font-semibold text-slate-800"
          >
            Current provider
          </label>
          <select
            id={`wl-provider-${index}`}
            value={provider}
            onChange={(e) => handleProviderChange(e.target.value as ProviderId)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
          >
            {PROVIDER_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
          {workloadErrors?.provider && (
            <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
              {workloadErrors.provider.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`wl-model-${index}`}
            className="block text-xs font-semibold text-slate-800"
          >
            Current model
          </label>
          <select
            id={`wl-model-${index}`}
            {...register(`workloads.${index}.modelId`)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
          >
            <option value="">Select a verified model...</option>
            {availableModels.map((m) => (
              <option key={m.id} value={m.id}>
                {m.displayName} ({m.id}) — {formatRate(m.pricingPer1M.inputUsd)}/
                {formatRate(m.pricingPer1M.outputUsd)} per 1M
              </option>
            ))}
          </select>
          {workloadErrors?.modelId && (
            <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
              {workloadErrors.modelId.message}
            </p>
          )}
        </div>
      </div>

      {/* Selected Model Capability Metadata Strip */}
      {selectedModel && selectedModel.includedInEngine && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5 text-xs text-slate-600">
          <span>
            <strong className="font-semibold text-slate-800">List rates:</strong>{" "}
            {formatRate(selectedModel.pricingPer1M.inputUsd)}/1M in ·{" "}
            {formatRate(selectedModel.pricingPer1M.outputUsd)}/1M out
          </span>
          <span>
            <strong className="font-semibold text-slate-800">Context:</strong>{" "}
            {selectedModel.contextWindowTokens.toLocaleString("en-US")}
          </span>
          <span>
            <strong className="font-semibold text-slate-800">Caching:</strong>{" "}
            {selectedModel.caching.supported
              ? `${formatRate(selectedModel.pricingPer1M.cachedInputReadUsd)}/1M read`
              : "Unsupported"}
          </span>
          <span>
            <strong className="font-semibold text-slate-800">Batch:</strong>{" "}
            {selectedModel.batch.supported && selectedModel.batch.discountRate > 0
              ? `${Math.round(selectedModel.batch.discountRate * 100)}% off`
              : selectedModel.batch.supported
                ? "0% text discount"
                : "Unsupported"}
          </span>
          {liveBaselineUsd !== null && (
            <span className="ml-auto rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono font-semibold text-slate-900 tabular-nums">
              Est. baseline:{" "}
              {liveBaselineUsd.toLocaleString("en-US", {
                style: "currency",
                currency: "USD",
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
              /mo
            </span>
          )}
        </div>
      )}

      {/* Row 2: Monthly Volume & Token Averages */}
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor={`wl-requests-${index}`}
            className="block text-xs font-semibold text-slate-800"
          >
            Monthly requests
          </label>
          <input
            id={`wl-requests-${index}`}
            type="number"
            min={1}
            max={1_000_000_000}
            step={1}
            placeholder="40000"
            {...register(`workloads.${index}.monthlyRequests`, {
              valueAsNumber: true,
            })}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
          />
          <p className="mt-1 text-xs text-slate-500">
            Total API calls/month (e.g., 40,000)
          </p>
          {workloadErrors?.monthlyRequests && (
            <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
              {workloadErrors.monthlyRequests.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`wl-input-tokens-${index}`}
            className="block text-xs font-semibold text-slate-800"
          >
            Avg input tokens / request
          </label>
          <input
            id={`wl-input-tokens-${index}`}
            type="number"
            min={1}
            max={1_000_000}
            step={1}
            placeholder="2000"
            {...register(`workloads.${index}.avgInputTokens`, {
              valueAsNumber: true,
            })}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
          />
          <p className="mt-1 text-xs text-slate-500">
            Prompt + system instructions + RAG context
          </p>
          {workloadErrors?.avgInputTokens && (
            <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
              {workloadErrors.avgInputTokens.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`wl-output-tokens-${index}`}
            className="block text-xs font-semibold text-slate-800"
          >
            Avg output tokens / request
          </label>
          <input
            id={`wl-output-tokens-${index}`}
            type="number"
            min={0}
            max={200_000}
            step={1}
            placeholder="500"
            {...register(`workloads.${index}.avgOutputTokens`, {
              valueAsNumber: true,
            })}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
          />
          <p className="mt-1 text-xs text-slate-500">
            Generated completion tokens (0 or more)
          </p>
          {workloadErrors?.avgOutputTokens && (
            <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
              {workloadErrors.avgOutputTokens.message}
            </p>
          )}
        </div>
      </div>

      {/* Row 3: Task, Quality, Caching Share & Batch Share */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor={`wl-task-${index}`}
            className="block text-xs font-semibold text-slate-800"
          >
            Task category
          </label>
          <select
            id={`wl-task-${index}`}
            {...register(`workloads.${index}.taskCategory`)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
          >
            {TASK_CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {workloadErrors?.taskCategory && (
            <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
              {workloadErrors.taskCategory.message}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center">
            <label
              htmlFor={`wl-quality-${index}`}
              className="block text-xs font-semibold text-slate-800"
            >
              Quality requirement
            </label>
            <InfoHint
              label="Explain quality requirement"
              description="Frontier limits selection to Tier 1 models; Good enough allows Tier 1–2 plus partial Tier 3 routing; Cheapest unlocks Tier 3 budget models verified for this task."
            />
          </div>
          <select
            id={`wl-quality-${index}`}
            {...register(`workloads.${index}.qualityRequirement`)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
          >
            {QUALITY_REQUIREMENT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {workloadErrors?.qualityRequirement && (
            <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
              {workloadErrors.qualityRequirement.message}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center">
            <label
              htmlFor={`wl-prefix-${index}`}
              className="block text-xs font-semibold text-slate-800"
            >
              Repeated prompt prefix (%)
            </label>
            <InfoHint
              label="Explain repeated prompt prefix"
              description="Percentage of average input tokens (e.g., system prompt, tool definitions, few-shot examples) repeated verbatim across requests and eligible for provider prompt caching."
            />
          </div>
          <input
            id={`wl-prefix-${index}`}
            type="number"
            min={0}
            max={100}
            step={1}
            placeholder="45"
            {...register(`workloads.${index}.repeatedPrefixPercent`, {
              valueAsNumber: true,
            })}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
          />
          <p className="mt-1 text-xs text-slate-500">
            Share of input shared across calls (caching)
          </p>
          {workloadErrors?.repeatedPrefixPercent && (
            <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
              {workloadErrors.repeatedPrefixPercent.message}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center">
            <label
              htmlFor={`wl-batch-${index}`}
              className="block text-xs font-semibold text-slate-800"
            >
              24h batch-eligible traffic (%)
            </label>
            <InfoHint
              label="Explain batch-eligible traffic"
              description="Share of requests (e.g., nightly classification, bulk summaries, offline evals) that can wait up to 24 hours for async Batch APIs instead of synchronous inference."
            />
          </div>
          <input
            id={`wl-batch-${index}`}
            type="number"
            min={0}
            max={100}
            step={1}
            placeholder="0"
            {...register(`workloads.${index}.batchEligiblePercent`, {
              valueAsNumber: true,
            })}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
          />
          <p className="mt-1 text-xs text-slate-500">
            Share tolerant of async batch queues
          </p>
          {workloadErrors?.batchEligiblePercent && (
            <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
              {workloadErrors.batchEligiblePercent.message}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
