import { SUPPORTED_PROVIDERS } from "@/config/landing";

function ProviderMonogram({ id }: { id: string }) {
  const badges: Record<string, string> = {
    openai: "OA",
    anthropic: "AN",
    google: "GG",
    mistral: "MS",
    deepseek: "DS",
    groq: "GQ",
  };

  return (
    <span
      aria-hidden="true"
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 font-mono text-xs font-semibold text-slate-800"
    >
      {badges[id] ?? "AI"}
    </span>
  );
}

export function ProvidersSection() {
  return (
    <section
      id="providers"
      aria-labelledby="providers-heading"
      className="border-b border-slate-200/80 bg-white py-14 sm:py-16"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-wider text-teal-700 uppercase">
              Verified Rate-Card Coverage
            </p>
            <h2
              id="providers-heading"
              className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl"
            >
              Six major provider ecosystems benchmarked from official docs
            </h2>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-slate-500">
            Independent pricing comparison verified 2026-12-18. TokenWise has
            no official partnership or endorsement from any provider listed.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SUPPORTED_PROVIDERS.map((provider) => (
            <div
              key={provider.id}
              className="flex items-start gap-3.5 rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300"
            >
              <ProviderMonogram id={provider.id} />
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {provider.name}
                  </h3>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    {provider.verifiedModelsCount} verified
                  </span>
                </div>
                <p className="text-xs font-medium text-teal-800">
                  {provider.category}
                </p>
                <p className="text-xs leading-relaxed text-slate-500">
                  {provider.modelExamples}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
