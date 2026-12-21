import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft, Calculator } from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { PublicReportView } from "@/components/results/PublicReportView";
import { buildReportMetadata } from "@/lib/reports/metadata";
import { getPublicReportLookup } from "@/lib/reports/report-service";

interface PublicReportPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: PublicReportPageProps): Promise<Metadata> {
  const { id } = await params;
  const lookup = await getPublicReportLookup(id);
  return buildReportMetadata(id, lookup);
}

export default async function PublicReportPage({
  params,
}: PublicReportPageProps) {
  const { id } = await params;
  const lookup = await getPublicReportLookup(id);

  if (lookup.status === "invalid_id" || lookup.status === "not_found") {
    notFound();
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/40">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <Link
          href="/"
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to TokenWise overview</span>
        </Link>

        {lookup.status === "found" ? (
          <PublicReportView report={lookup.report} />
        ) : (
          <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
            <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              <span>
                {lookup.status === "expired"
                  ? "Report Expired"
                  : lookup.status === "unavailable_visibility"
                    ? "Report Private or Revoked"
                    : "Report Storage Temporarily Unavailable"}
              </span>
            </div>

            <h1 className="mt-4 text-2xl font-semibold text-slate-950">
              {lookup.status === "expired"
                ? "This optimization snapshot has expired"
                : lookup.status === "unavailable_visibility"
                  ? "This report is not publicly shared"
                  : "Unable to load saved reports right now"}
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
              {lookup.status === "db_unavailable"
                ? "Persistent report storage could not be reached. You can still run deterministic LLM cost calculations locally with no account required."
                : "You can create a fresh LLM spend optimization breakdown in seconds using current verified provider rates."}
            </p>

            <div className="mt-6">
              <Link
                href="/optimizer"
                className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
              >
                <Calculator className="h-4 w-4" aria-hidden="true" />
                <span>Open LLM Spend Calculator</span>
              </Link>
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
