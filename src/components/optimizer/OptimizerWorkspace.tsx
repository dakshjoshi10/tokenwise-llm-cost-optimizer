"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Calculator,
  FileSpreadsheet,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { calculateOptimizationReport } from "@/lib/optimization";
import { getScenarioPresetById } from "@/config/scenarios";
import type { OptimizationReport } from "@/lib/optimization/types";
import {
  clearWorkloadState,
  loadWorkloadState,
  saveWorkloadState,
} from "@/lib/storage/workloads";
import {
  DEFAULT_OPTIMIZATION_ASSUMPTIONS,
  OptimizerWorkspaceSchema,
  WORKLOAD_LIMITS,
  createDefaultWorkload,
  createExampleWorkloads,
  createWorkloadId,
  type OptimizerWorkspaceInput,
} from "@/lib/validation/workload";
import type { WorkloadInput } from "@/types/workload";
import { AdvancedAssumptionsPanel } from "@/components/optimizer/AdvancedAssumptionsPanel";
import { AiIntakePanel } from "@/components/optimizer/AiIntakePanel";
import { WorkloadCard } from "@/components/optimizer/WorkloadCard";
import { ResultsDashboard } from "@/components/results/ResultsDashboard";

type InputMode = "manual" | "ai";

const subscribeEmpty = () => () => {};

export function OptimizerWorkspace() {
  const [inputMode, setInputMode] = useState<InputMode>("manual");
  const hasLoadedStorageRef = useRef(false);
  const [storageNotice, setStorageNotice] = useState<string | null>(null);
  const urlPresetId = useSyncExternalStore(
    subscribeEmpty,
    () => new URLSearchParams(window.location.search).get("preset"),
    () => null,
  );
  const activeUrlPreset = getScenarioPresetById(urlPresetId);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [report, setReport] = useState<OptimizationReport | null>(null);
  const [viewStage, setViewStage] = useState<"editor" | "results">("editor");
  const [calculationError, setCalculationError] = useState<string | null>(null);

  const {
    control,
    register,
    watch,
    setValue,
    reset,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<OptimizerWorkspaceInput>({
    resolver: zodResolver(OptimizerWorkspaceSchema),
    defaultValues: {
      workloads: [
        createDefaultWorkload({
          id: "initial-default-workload",
        }),
      ],
      assumptions: { ...DEFAULT_OPTIMIZATION_ASSUMPTIONS },
    },
    mode: "onSubmit",
  });

  const { fields, append, remove, insert } = useFieldArray({
    control,
    name: "workloads",
    keyName: "fieldKey",
  });

  const watchedWorkloads = useWatch({ control, name: "workloads" });
  const watchedAssumptions = useWatch({ control, name: "assumptions" });

  // Load persisted client workloads or ?preset= scenario safely after mount
  useEffect(() => {
    const loaded = loadWorkloadState();
    if (activeUrlPreset) {
      reset({
        workloads: [{ ...activeUrlPreset.workload }],
        assumptions: loaded.assumptions,
      });
    } else {
      reset({
        workloads: loaded.workloads,
        assumptions: loaded.assumptions,
      });
    }
    hasLoadedStorageRef.current = true;
  }, [activeUrlPreset, reset]);

  // Auto-save edits to versioned localStorage once initial storage load finishes
  useEffect(() => {
    if (!hasLoadedStorageRef.current || !watchedWorkloads || !watchedAssumptions) {
      return;
    }
    saveWorkloadState(
      watchedWorkloads as WorkloadInput[],
      watchedAssumptions as typeof DEFAULT_OPTIMIZATION_ASSUMPTIONS,
    );
  }, [watchedWorkloads, watchedAssumptions]);

  const handleAddWorkload = () => {
    if (fields.length >= WORKLOAD_LIMITS.MAX_WORKLOADS) return;
    setConfirmClearOpen(false);
    append(
      createDefaultWorkload({
        name: `Workload #${fields.length + 1}`,
      }),
    );
  };

  const handleDuplicateWorkload = (index: number) => {
    if (fields.length >= WORKLOAD_LIMITS.MAX_WORKLOADS) return;
    const source = getValues(`workloads.${index}`);
    if (!source) return;
    insert(index + 1, {
      ...source,
      id: createWorkloadId(),
      name: `${source.name} (Copy)`.slice(
        0,
        WORKLOAD_LIMITS.MAX_WORKLOAD_NAME_LENGTH,
      ),
    });
  };

  const handleRemoveWorkload = (index: number) => {
    if (fields.length <= 1) return;
    remove(index);
  };

  const handleLoadExample = () => {
    setConfirmClearOpen(false);
    setCalculationError(null);
    setStorageNotice(
      "Loaded clearly labelled illustrative example workloads. Adjust numbers to match your production traffic.",
    );
    reset({
      workloads: createExampleWorkloads(),
      assumptions: getValues("assumptions"),
    });
    setInputMode("manual");
    setViewStage("editor");
  };

  const handleConfirmClearAll = () => {
    clearWorkloadState();
    reset({
      workloads: [createDefaultWorkload()],
      assumptions: { ...DEFAULT_OPTIMIZATION_ASSUMPTIONS },
    });
    setConfirmClearOpen(false);
    setReport(null);
    setCalculationError(null);
    setViewStage("editor");
    setStorageNotice("All workloads cleared.");
  };

  const handleApplyAiWorkloads = (
    extracted: WorkloadInput[],
    mode: "append" | "replace",
  ) => {
    setCalculationError(null);
    const current = getValues("workloads");
    const nextWorkloads =
      mode === "replace"
        ? extracted.slice(0, WORKLOAD_LIMITS.MAX_WORKLOADS)
        : [...current, ...extracted].slice(0, WORKLOAD_LIMITS.MAX_WORKLOADS);

    reset({
      workloads: nextWorkloads,
      assumptions: getValues("assumptions"),
    });
    setInputMode("manual");
    setStorageNotice(
      `Applied ${extracted.length} reviewed ${extracted.length === 1 ? "workload" : "workloads"} into the calculator. Review values below and click "Calculate savings".`,
    );
  };

  const runCalculation = (data: OptimizerWorkspaceInput) => {
    setCalculationError(null);
    try {
      const nextReport = calculateOptimizationReport(
        data.workloads,
        data.assumptions,
      );
      setReport(nextReport);
      setViewStage("results");
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (error) {
      setCalculationError(
        error instanceof Error
          ? error.message
          : "Unable to calculate savings from the provided workload values.",
      );
    }
  };

  const handleRecalculate = () => {
    const current = getValues();
    handleSubmit(runCalculation)({
      preventDefault() {},
    } as React.BaseSyntheticEvent);
    void current;
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700 tabular-nums">
              {fields.length}/{WORKLOAD_LIMITS.MAX_WORKLOADS} workloads configured
            </span>
            <span className="inline-flex items-center rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
              {viewStage === "results"
                ? "Results View"
                : inputMode === "ai"
                  ? "AI Intake Mode"
                  : "Manual Configuration"}
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
            LLM Spend &amp; Optimization Calculator
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600">
            Model your production API workloads using verified provider pricing
            and task-specific quality tiers. Workloads save locally in your
            browser.
          </p>
        </div>

        {report && viewStage === "editor" && (
          <button
            type="button"
            onClick={() => setViewStage("results")}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-100 focus-visible:outline-2 focus-visible:outline-teal-700"
          >
            <span>Return to last results</span>
          </button>
        )}
      </header>

      {/* Workflow Progress Stepper: Configure -> Analyze -> Review -> Share */}
      <nav aria-label="Calculator workflow steps" className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-2xs">
        <ol className="grid grid-cols-2 gap-2 text-xs font-medium sm:grid-cols-4">
          {[
            { num: "1", label: "Configure", active: viewStage === "editor" },
            { num: "2", label: "Analyze", active: viewStage === "editor" },
            { num: "3", label: "Review", active: viewStage === "results" },
            { num: "4", label: "Share", active: viewStage === "results" },
          ].map((step) => (
            <li
              key={step.label}
              className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 ${
                step.active
                  ? "bg-teal-50/80 font-semibold text-teal-900"
                  : "text-slate-500"
              }`}
            >
              <span
                className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                  step.active
                    ? "bg-[#080F1E] text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {step.num}
              </span>
              <span>{step.label}</span>
            </li>
          ))}
        </ol>
      </nav>

      {viewStage === "results" && report ? (
        <ResultsDashboard
          report={report}
          onEditWorkloads={() => setViewStage("editor")}
          onRecalculate={handleRecalculate}
          onStartNewAnalysis={handleConfirmClearAll}
        />
      ) : (
        <div className="space-y-6">
          {/* Input Mode Switcher & Workspace Utility Toolbar */}
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:flex-row sm:items-center sm:px-5">
            <div
              role="tablist"
              aria-label="Workload input mode"
              className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={inputMode === "manual"}
                onClick={() => setInputMode("manual")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  inputMode === "manual"
                    ? "bg-white text-slate-950 shadow-xs"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Manual workload entry</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={inputMode === "ai"}
                onClick={() => setInputMode("ai")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  inputMode === "ai"
                    ? "bg-white text-slate-950 shadow-xs"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                <span>Describe with AI</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleLoadExample}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-teal-700"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Load example workload</span>
              </button>

              <button
                type="button"
                onClick={() => setConfirmClearOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-teal-700"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear all</span>
              </button>
            </div>
          </div>

          {confirmClearOpen && (
            <div
              role="alertdialog"
              aria-label="Confirm clearing all workloads"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-950"
            >
              <span className="font-medium">
                Clear all saved workloads and reset assumptions to defaults?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmClearOpen(false)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1 font-semibold text-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmClearAll}
                  className="rounded-lg bg-rose-700 px-3 py-1 font-semibold text-white hover:bg-rose-800"
                >
                  Yes, clear all
                </button>
              </div>
            </div>
          )}

          {storageNotice && (
            <div
              role="status"
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-700"
            >
              <span>{storageNotice}</span>
              <button
                type="button"
                onClick={() => setStorageNotice(null)}
                className="font-semibold text-slate-900 hover:underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {inputMode === "ai" ? (
            <AiIntakePanel
              onApplyWorkloads={handleApplyAiWorkloads}
              onSwitchToManual={() => setInputMode("manual")}
            />
          ) : (
            <form
              onSubmit={handleSubmit(runCalculation)}
              noValidate
              className="space-y-5"
            >
              <div className="space-y-4">
                {fields.map((field, index) => (
                  <WorkloadCard
                    key={field.fieldKey}
                    index={index}
                    totalCount={fields.length}
                    register={register}
                    watch={watch}
                    setValue={setValue}
                    errors={errors.workloads}
                    onDuplicate={handleDuplicateWorkload}
                    onRemove={handleRemoveWorkload}
                    canDuplicate={fields.length < WORKLOAD_LIMITS.MAX_WORKLOADS}
                  />
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={fields.length >= WORKLOAD_LIMITS.MAX_WORKLOADS}
                  onClick={handleAddWorkload}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 shadow-xs transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-teal-700"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>
                    Add workload ({fields.length}/{WORKLOAD_LIMITS.MAX_WORKLOADS}
                    )
                  </span>
                </button>

                <span className="text-xs text-slate-500">
                  Manually entered workloads never leave your browser.
                </span>
              </div>

              <AdvancedAssumptionsPanel
                register={register}
                errors={errors.assumptions}
                onResetDefaults={() =>
                  setValue("assumptions", { ...DEFAULT_OPTIMIZATION_ASSUMPTIONS })
                }
              />

              {(errors.workloads?.root || calculationError) && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
                >
                  {calculationError ?? errors.workloads?.root?.message}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="text-xs text-slate-600">
                  <p className="font-semibold text-slate-900">
                    Ready to compute deterministic savings?
                  </p>
                  <p className="mt-0.5">
                    Calculates baseline expenditure, eligible model downgrades,
                    prompt caching, batch APIs, intelligent routing, and the
                    optional 20% Meterline scenario.
                  </p>
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                >
                  <Calculator className="h-4 w-4" aria-hidden="true" />
                  <span>Calculate my savings</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
