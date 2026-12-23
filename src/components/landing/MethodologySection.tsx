import { AlertCircle, BookOpen, Calculator, Cpu } from "lucide-react";

const PILLARS = [
  {
    icon: BookOpen,
    title: "Official provider documentation",
    body: "Per-token rates, context thresholds, cache write/read multipliers, and batch exclusions are sourced directly from published provider rate cards with a recorded check date (2026-12-18). Unverified entries are excluded.",
  },
  {
    icon: Cpu,
    title: "Task-specific quality tiers",
    body: "Models are grouped per workload category (chat, extraction, summarization, coding, RAG, agentic) using public leaderboards, coding benchmarks, and official capability docs—never parameter count or price alone.",
  },
  {
    icon: Calculator,
    title: "Strictly deterministic math",
    body: "Cost breakdowns and model recommendations are computed strictly by deterministic TypeScript code. Live Groq AI extraction helps convert plain-English descriptions into editable form fields—always reviewed by you first, bounded by a $5/day cap, and backed by full manual fallback.",
  },
  {
    icon: AlertCircle,
    title: "Estimates, not guarantees",
    body: "Actual API spend varies with prompt length distributions, cache hit rates, and reasoning tokens. Always benchmark recommended model substitutions against your own production evaluation suite before migrating traffic.",
  },
] as const;

export function MethodologySection() {
  return (
    <section
      id="methodology"
      aria-labelledby="methodology-heading"
      className="border-b border-slate-200/80 bg-slate-50/70 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl space-y-2.5">
            <p className="text-xs font-semibold tracking-wider text-teal-700 uppercase">
              Methodology &amp; Transparency
            </p>
            <h2
              id="methodology-heading"
              className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl"
            >
              Show the math, cite the source, respect the edge cases
            </h2>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-600">
            <span className="font-semibold text-slate-900">Catalog snapshot:</span>{" "}
            Verified provider pricing audited 2026-12-18 across 23 engine-eligible models.
          </div>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-6"
              >
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="space-y-1.5">
                  <h3 className="text-base font-semibold text-slate-950">
                    {pillar.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600">
                    {pillar.body}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
