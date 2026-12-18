import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CalendarClock, CheckCircle2, ExternalLink } from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import {
  PRICING_CATALOG,
  PRICING_CATALOG_VERIFIED_DATE,
  getEngineModels,
} from "@/lib/pricing/catalog";

export const metadata: Metadata = {
  title: "Optimizer Foundation — TokenWise by Meterline",
  description:
    "Day 1 foundation for the TokenWise LLM workload optimizer and verified six-provider pricing catalog.",
};

function formatUsd(value: number | null): string {
  if (value === null) {
    return "N/A";
  }
  return `$${value.toFixed(value < 0.1 ? 3 : 2)}`;
}

export default function OptimizerFoundationPage() {
  const engineModels = getEngineModels();
  const excludedModels = PRICING_CATALOG.filter((m) => !m.includedInEngine);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/40">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to TokenWise overview</span>
        </Link>

        {/* Foundation Status Banner */}
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
            <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Day 1 Foundation — Interactive Calculator Ships Day 2</span>
          </div>

          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
            TokenWise Optimizer Workspace
          </h1>
          <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
            This route is reserved for the multi-line workload intake and
            deterministic cost optimization engine. To avoid displaying
            nonfunctional controls, form inputs and cost calculations are
            intentionally withheld until Day 2 implementation—while our
            verified six-provider pricing catalog is live below for audit.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Day 1 (Live Now)
              </p>
              <p className="mt-1.5 text-sm font-medium text-slate-900">
                Verified pricing schema &amp; task quality tiers
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {engineModels.length} engine-eligible models across 6 providers,
                verified {PRICING_CATALOG_VERIFIED_DATE}.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold tracking-wide text-teal-700 uppercase">
                Day 2 (Next)
              </p>
              <p className="mt-1.5 text-sm font-medium text-slate-900">
                Multi-line form &amp; deterministic cost engine
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Persistent workload lines, downgrade tiers, caching, batching,
                routing, and 20% Meterline math.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Days 3–4 (Planned)
              </p>
              <p className="mt-1.5 text-sm font-medium text-slate-900">
                Plain-English AI intake, results &amp; share links
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Schema-validated Groq extraction with manual fallback, lead
                capture, and PII-free report URLs.
              </p>
            </div>
          </div>
        </section>

        {/* Live Verified Pricing Catalog Table */}
        <section
          aria-labelledby="catalog-heading"
          className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2
                id="catalog-heading"
                className="text-lg font-semibold text-slate-950 sm:text-xl"
              >
                Verified Engine Pricing Catalog (Per 1M Tokens)
              </h2>
              <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                Single source of truth validated at build time via Zod. Checked{" "}
                {PRICING_CATALOG_VERIFIED_DATE}.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-800">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{engineModels.length} verified models ready</span>
            </span>
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-3 pr-4">Provider</th>
                  <th className="py-3 pr-4">Model ID</th>
                  <th className="py-3 pr-4">Tier</th>
                  <th className="py-3 pr-4">Input</th>
                  <th className="py-3 pr-4">Output</th>
                  <th className="py-3 pr-4">Cache Read</th>
                  <th className="py-3 pr-4">Batch</th>
                  <th className="py-3">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {engineModels.map((model) => (
                  <tr key={model.id} className="hover:bg-slate-50/60">
                    <td className="py-3 pr-4 font-medium text-slate-900">
                      {model.providerLabel}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-700">
                      {model.id}
                    </td>
                    <td className="py-3 pr-4 capitalize text-slate-600">
                      {model.tier}
                    </td>
                    <td className="py-3 pr-4 font-mono text-slate-900">
                      {formatUsd(model.pricingPer1M.inputUsd)}
                    </td>
                    <td className="py-3 pr-4 font-mono text-slate-900">
                      {formatUsd(model.pricingPer1M.outputUsd)}
                    </td>
                    <td className="py-3 pr-4 font-mono text-slate-700">
                      {formatUsd(model.pricingPer1M.cachedInputReadUsd)}
                    </td>
                    <td className="py-3 pr-4 text-slate-600">
                      {model.batch.supported
                        ? model.batch.discountRate > 0
                          ? `${Math.round(model.batch.discountRate * 100)}% off`
                          : "0% (std rate)"
                        : "Unsupported"}
                    </td>
                    <td className="py-3">
                      <a
                        href={model.officialPricingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-900 focus-visible:outline-2 focus-visible:outline-teal-700"
                      >
                        <span>Docs</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {excludedModels.length > 0 && (
            <div className="mt-6 rounded-xl border border-amber-200/80 bg-amber-50/50 p-4">
              <h3 className="text-xs font-semibold tracking-wide text-amber-900 uppercase">
                Excluded / Unverified Entries ({excludedModels.length})
              </h3>
              <p className="mt-1 text-xs text-amber-800">
                The following entries are intentionally excluded from automated
                engine calculations due to Preview status or Enterprise-only
                custom pricing:
              </p>
              <ul className="mt-2 space-y-1 text-xs text-amber-900">
                {excludedModels.map((model) => (
                  <li key={model.id}>
                    <span className="font-mono font-medium">{model.id}</span> (
                    {model.providerLabel} — {model.status.replace("_", " ")}):{" "}
                    {model.limitations}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
