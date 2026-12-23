import { FileSpreadsheet, GitCompare, Share2 } from "lucide-react";

const STEPS = [
  {
    step: "01",
    title: "Describe your AI workload",
    description:
      "Enter each production workload line—provider, model, monthly request volume, token lengths, task category, and quality tolerance—or translate plain English into structured fields for review.",
    icon: FileSpreadsheet,
  },
  {
    step: "02",
    title: "Compare costs and optimization opportunities",
    description:
      "Deterministic pricing rules evaluate task-safe model downgrades, prompt caching thresholds, batch windows, smart routing splits, and committed capacity without double-counting.",
    icon: GitCompare,
  },
  {
    step: "03",
    title: "Review and share your personalized savings report",
    description:
      "Inspect per-line model trade-offs, lever-by-lever dollar attribution, and save or share a clean public report URL stripped of personal email and company details.",
    icon: Share2,
  },
] as const;

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="border-b border-slate-200/80 bg-slate-50/70 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl space-y-2.5">
          <p className="text-xs font-semibold tracking-wider text-teal-700 uppercase">
            How it works
          </p>
          <h2
            id="how-it-works-heading"
            className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl"
          >
            From raw workload estimate to a defensible savings plan
          </h2>
          <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
            Built for engineering leads and founders who want transparent math
            they can audit before touching production prompts.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.step}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-600">
                      Step {item.step}
                    </span>
                  </div>
                  <h3 className="mt-5 text-base font-semibold text-slate-950">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
