import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { SampleReportPreview } from "@/components/landing/SampleReportPreview";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-slate-50 via-white to-teal-50/20">
      <div
        aria-hidden="true"
        className="bg-grid-subtle pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(to_bottom,white_60%,transparent)]"
      />
      <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 py-10 sm:px-6 sm:py-12 md:py-14 lg:grid-cols-12 lg:gap-10">
        <div className="min-w-0 space-y-5 lg:col-span-5">
          <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-teal-200 bg-teal-50/90 px-3 py-1 text-xs font-semibold text-teal-800">
            <span className="h-1.5 w-1.5 rounded-full bg-teal-600" />
            <span>Intelligence shouldn&apos;t come with an inflated bill</span>
          </div>

          <h1 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
            Smarter models. Lower costs.
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Discover where your LLM budget goes and find cheaper models, caching
            strategies, and smarter routing without sacrificing the quality you
            need.
          </p>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/optimizer"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              <span>Calculate my savings</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            <a
              href="#how-it-works"
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              See how it works
            </a>
          </div>

          <p className="flex items-start gap-2 text-xs font-medium text-slate-500 sm:items-center sm:text-sm">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 sm:mt-0"
              aria-hidden="true"
            />
            <span>Free to use. No signup required. Transparent calculations.</span>
          </p>
        </div>

        <div className="min-w-0 lg:col-span-7">
          <SampleReportPreview />
        </div>
      </div>
    </section>
  );
}
