"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Sparkles,
} from "lucide-react";
import { getEngineModels, getModelById } from "@/lib/pricing/catalog";
import {
  QUALITY_REQUIREMENT_OPTIONS,
  TASK_CATEGORY_OPTIONS,
  WorkloadInputSchema,
  createWorkloadId,
} from "@/lib/validation/workload";
import type { ProviderId } from "@/types/pricing";
import type {
  ExtractedWorkloadDraft,
  FieldProvenance,
  QualityRequirement,
  TaskCategory,
  WorkloadInput,
} from "@/types/workload";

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

const SAMPLE_PROMPTS: ReadonlyArray<{ label: string; text: string }> = [
  {
    label: "Support bot + nightly classifier",
    text: "We use a customer support chatbot on GPT-6.2 Sol for around 40,000 requests per month, with approximately 2,000 input tokens (mostly shared instructions) and 500 output tokens per request. We also classify 200,000 support tickets every night using Claude Sonnet 5.5 where a cheap reliable model is plenty.",
  },
  {
    label: "Code assistant + RAG Q&A",
    text: "Our IDE coding agent handles 25,000 calls/month on Claude Opus 5.5 averaging 4,000 input tokens and 900 output tokens where frontier quality matters. Separately, our internal documentation RAG search runs 120,000 real-time queries/month on GPT-6.1 Terra.",
  },
];

interface AiIntakeStatus {
  aiEnabled: boolean;
  model: string;
  reason: string;
}

interface AiIntakePanelProps {
  onApplyWorkloads: (workloads: WorkloadInput[], mode: "append" | "replace") => void;
  onSwitchToManual: () => void;
}

function ProvenancePill({ status }: { status: FieldProvenance }) {
  if (status === "explicit") {
    return (
      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
        Explicit
      </span>
    );
  }
  if (status === "inferred") {
    return (
      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
        Inferred
      </span>
    );
  }
  return (
    <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-800">
      Missing
    </span>
  );
}

export function AiIntakePanel({
  onApplyWorkloads,
  onSwitchToManual,
}: AiIntakePanelProps) {
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<AiIntakeStatus | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<ExtractedWorkloadDraft[]>([]);
  const [overallNotes, setOverallNotes] = useState<string[]>([]);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [applyMode, setApplyMode] = useState<"append" | "replace">("append");

  useEffect(() => {
    let active = true;
    fetch("/api/intake")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: AiIntakeStatus | null) => {
        if (active && data) setStatus(data);
      })
      .catch(() => {
        // Leave status null safely
      });
    return () => {
      active = false;
    };
  }, []);

  const handleExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setApplyError(null);

    if (description.trim().length < 10) {
      setErrorMsg("Please enter at least 10 characters describing your workload.");
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
      });

      const payload = (await response.json()) as {
        error?: string;
        drafts?: ExtractedWorkloadDraft[];
        overallNotes?: string[];
      };

      if (!response.ok || !payload.drafts) {
        setErrorMsg(
          payload.error ??
            "Could not extract workloads automatically. Please enter them manually.",
        );
        return;
      }

      setDrafts(payload.drafts);
      setOverallNotes(payload.overallNotes ?? []);
    } catch {
      setErrorMsg(
        "Network error while contacting the AI extraction endpoint. Existing workloads remain untouched.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const updateDraft = (
    idx: number,
    patch: Partial<ExtractedWorkloadDraft>,
  ) => {
    setDrafts((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    );
  };

  const handleDraftProviderChange = (idx: number, provider: ProviderId) => {
    const firstModel = ENGINE_MODELS.find((m) => m.provider === provider);
    updateDraft(idx, {
      provider,
      modelId: firstModel?.id ?? null,
    });
  };

  const handleConfirmDrafts = () => {
    setApplyError(null);
    const validatedWorkloads: WorkloadInput[] = [];

    for (let i = 0; i < drafts.length; i++) {
      const d = drafts[i]!;
      const candidate = {
        id: d.id || createWorkloadId(),
        name: d.name?.trim() ?? "",
        provider: d.provider,
        modelId: d.modelId ?? "",
        monthlyRequests: d.monthlyRequests,
        avgInputTokens: d.avgInputTokens,
        avgOutputTokens: d.avgOutputTokens,
        taskCategory: d.taskCategory,
        qualityRequirement: d.qualityRequirement,
        repeatedPrefixPercent: d.repeatedPrefixPercent ?? 0,
        batchEligiblePercent: d.batchEligiblePercent ?? 0,
      };

      const check = WorkloadInputSchema.safeParse(candidate);
      if (!check.success) {
        const issue = check.error.issues[0];
        setApplyError(
          `Draft #${i + 1} (${d.name || "Untitled"}): ${issue?.message ?? "Please fill all highlighted missing fields before applying."}`,
        );
        return;
      }
      validatedWorkloads.push(check.data);
    }

    onApplyWorkloads(validatedWorkloads, applyMode);
  };

  return (
    <section
      aria-label="Describe workloads in plain English"
      className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>AI Workload Extraction (Review Before Calculating)</span>
          </div>
          <h2 className="mt-2.5 text-lg font-semibold text-slate-950">
            Describe your LLM usage in plain English
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            The parser extracts structured workload fields and flags anything it
            inferred or left missing. No prices or recommendations are invented by
            the AI.
          </p>
        </div>
      </div>

      {status && !status.aiEnabled && (
        <div
          role="status"
          className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-950"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">
                Live AI extraction is currently unconfigured on this server
              </p>
              <p className="mt-1 leading-relaxed text-amber-900">
                {status.reason}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSwitchToManual}
            className="shrink-0 rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-semibold text-amber-950 hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-teal-700"
          >
            Use manual entry
          </button>
        </div>
      )}

      <form onSubmit={handleExtract} className="space-y-4">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="ai-workload-description"
              className="text-xs font-semibold text-slate-800"
            >
              Workload description (max 3,000 characters)
            </label>
            <span className="text-xs text-slate-500">
              {description.length.toLocaleString("en-US")} / 3,000
            </span>
          </div>

          <textarea
            id="ai-workload-description"
            rows={4}
            maxLength={3000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Example: We run a support chatbot using GPT-6.2 Sol for 40,000 calls/month (~2,000 input tokens with a shared system prompt, ~500 output tokens) and classify 200k tickets every night."
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm leading-relaxed text-slate-950 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
          />

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">
              Try a sample prompt:
            </span>
            {SAMPLE_PROMPTS.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => setDescription(sample.text)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-teal-700"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900"
          >
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={onSwitchToManual}
              className="shrink-0 font-semibold text-rose-950 underline underline-offset-2"
            >
              Continue in manual editor
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={isLoading || (status !== null && !status.aiEnabled)}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-teal-700"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Extracting workloads...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Extract structured fields</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onSwitchToManual}
            className="text-xs font-medium text-slate-600 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-teal-700"
          >
            Prefer entering fields directly? Switch to manual entry
          </button>
        </div>
      </form>

      {/* Extracted Drafts Review Panel */}
      {drafts.length > 0 && (
        <div className="space-y-4 border-t border-slate-200 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-base font-semibold text-slate-950">
                <CheckCircle2
                  className="h-4 w-4 text-teal-700"
                  aria-hidden="true"
                />
                <span>
                  Review {drafts.length} Extracted{" "}
                  {drafts.length === 1 ? "Workload" : "Workloads"} Before
                  Calculating
                </span>
              </h3>
              <p className="mt-0.5 text-xs text-slate-600">
                Complete any <span className="font-semibold text-rose-700">Missing</span>{" "}
                fields and confirm <span className="font-semibold text-amber-700">Inferred</span>{" "}
                values before running deterministic cost math.
              </p>
            </div>
          </div>

          {overallNotes.length > 0 && (
            <ul className="list-disc space-y-1 rounded-xl bg-slate-50 px-6 py-3 text-xs text-slate-600">
              {overallNotes.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          )}

          {drafts.map((draft, idx) => {
            const modelsForProvider = draft.provider
              ? ENGINE_MODELS.filter((m) => m.provider === draft.provider)
              : ENGINE_MODELS;
            const currentModelValid = draft.modelId
              ? Boolean(getModelById(draft.modelId)?.includedInEngine)
              : false;

            return (
              <div
                key={draft.id}
                className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Extracted Draft #{idx + 1}
                  </span>
                </div>

                {draft.extractionNotes.length > 0 && (
                  <p className="text-xs text-slate-600">
                    Notes: {draft.extractionNotes.join(" · ")}
                  </p>
                )}

                <div className="grid gap-3.5 sm:grid-cols-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-slate-800">
                        Workload name
                      </label>
                      <ProvenancePill status={draft.provenance.name} />
                    </div>
                    <input
                      type="text"
                      value={draft.name ?? ""}
                      onChange={(e) => updateDraft(idx, { name: e.target.value })}
                      className={`mt-1 w-full rounded-lg border px-2.5 py-1.5 text-sm ${
                        !draft.name
                          ? "border-rose-300 bg-rose-50/30"
                          : "border-slate-300 bg-white"
                      }`}
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-slate-800">
                        Provider
                      </label>
                      <ProvenancePill status={draft.provenance.provider} />
                    </div>
                    <select
                      value={draft.provider ?? ""}
                      onChange={(e) =>
                        handleDraftProviderChange(idx, e.target.value as ProviderId)
                      }
                      className={`mt-1 w-full rounded-lg border px-2.5 py-1.5 text-sm ${
                        !draft.provider
                          ? "border-rose-300 bg-rose-50/30"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      <option value="">Select provider...</option>
                      {PROVIDER_OPTIONS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-slate-800">
                        Model
                      </label>
                      <ProvenancePill status={draft.provenance.modelId} />
                    </div>
                    <select
                      value={currentModelValid ? (draft.modelId ?? "") : ""}
                      onChange={(e) =>
                        updateDraft(idx, { modelId: e.target.value || null })
                      }
                      className={`mt-1 w-full rounded-lg border px-2.5 py-1.5 text-sm ${
                        !draft.modelId
                          ? "border-rose-300 bg-rose-50/30"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      <option value="">Select model...</option>
                      {modelsForProvider.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.displayName} ({m.id})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-slate-800">
                        Monthly requests
                      </label>
                      <ProvenancePill status={draft.provenance.monthlyRequests} />
                    </div>
                    <input
                      type="number"
                      min={1}
                      value={draft.monthlyRequests ?? ""}
                      onChange={(e) =>
                        updateDraft(idx, {
                          monthlyRequests:
                            e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                      className={`mt-1 w-full rounded-lg border px-2.5 py-1.5 text-sm ${
                        draft.monthlyRequests === null
                          ? "border-rose-300 bg-rose-50/30"
                          : "border-slate-300 bg-white"
                      }`}
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-slate-800">
                        Avg input tokens
                      </label>
                      <ProvenancePill status={draft.provenance.avgInputTokens} />
                    </div>
                    <input
                      type="number"
                      min={1}
                      value={draft.avgInputTokens ?? ""}
                      onChange={(e) =>
                        updateDraft(idx, {
                          avgInputTokens:
                            e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                      className={`mt-1 w-full rounded-lg border px-2.5 py-1.5 text-sm ${
                        draft.avgInputTokens === null
                          ? "border-rose-300 bg-rose-50/30"
                          : "border-slate-300 bg-white"
                      }`}
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-slate-800">
                        Avg output tokens
                      </label>
                      <ProvenancePill status={draft.provenance.avgOutputTokens} />
                    </div>
                    <input
                      type="number"
                      min={0}
                      value={draft.avgOutputTokens ?? ""}
                      onChange={(e) =>
                        updateDraft(idx, {
                          avgOutputTokens:
                            e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                      className={`mt-1 w-full rounded-lg border px-2.5 py-1.5 text-sm ${
                        draft.avgOutputTokens === null
                          ? "border-rose-300 bg-rose-50/30"
                          : "border-slate-300 bg-white"
                      }`}
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-slate-800">
                        Task category
                      </label>
                      <ProvenancePill status={draft.provenance.taskCategory} />
                    </div>
                    <select
                      value={draft.taskCategory ?? ""}
                      onChange={(e) =>
                        updateDraft(idx, {
                          taskCategory: (e.target.value || null) as TaskCategory | null,
                        })
                      }
                      className={`mt-1 w-full rounded-lg border px-2.5 py-1.5 text-sm ${
                        !draft.taskCategory
                          ? "border-rose-300 bg-rose-50/30"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      <option value="">Select task...</option>
                      {TASK_CATEGORY_OPTIONS.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-slate-800">
                        Quality requirement
                      </label>
                      <ProvenancePill
                        status={draft.provenance.qualityRequirement}
                      />
                    </div>
                    <select
                      value={draft.qualityRequirement ?? ""}
                      onChange={(e) =>
                        updateDraft(idx, {
                          qualityRequirement: (e.target.value || null) as
                            | QualityRequirement
                            | null,
                        })
                      }
                      className={`mt-1 w-full rounded-lg border px-2.5 py-1.5 text-sm ${
                        !draft.qualityRequirement
                          ? "border-rose-300 bg-rose-50/30"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      <option value="">Select quality tier...</option>
                      {QUALITY_REQUIREMENT_OPTIONS.map((q) => (
                        <option key={q.value} value={q.value}>
                          {q.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <label className="text-xs font-semibold text-slate-800">
                          Prefix %
                        </label>
                        <ProvenancePill
                          status={draft.provenance.repeatedPrefixPercent}
                        />
                      </div>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={draft.repeatedPrefixPercent ?? 0}
                        onChange={(e) =>
                          updateDraft(idx, {
                            repeatedPrefixPercent: Number(e.target.value),
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <label className="text-xs font-semibold text-slate-800">
                          Batch %
                        </label>
                        <ProvenancePill
                          status={draft.provenance.batchEligiblePercent}
                        />
                      </div>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={draft.batchEligiblePercent ?? 0}
                        onChange={(e) =>
                          updateDraft(idx, {
                            batchEligiblePercent: Number(e.target.value),
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {applyError && (
            <p
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800"
            >
              {applyError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4 text-xs text-slate-700">
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="radio"
                  name="ai-apply-mode"
                  checked={applyMode === "append"}
                  onChange={() => setApplyMode("append")}
                />
                <span>Append to existing workloads</span>
              </label>
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="radio"
                  name="ai-apply-mode"
                  checked={applyMode === "replace"}
                  onChange={() => setApplyMode("replace")}
                />
                <span>Replace existing workloads</span>
              </label>
            </div>

            <button
              type="button"
              onClick={handleConfirmDrafts}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-teal-700"
            >
              <span>Confirm &amp; load into calculator</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
