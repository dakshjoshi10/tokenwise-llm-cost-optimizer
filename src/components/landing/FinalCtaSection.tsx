import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function FinalCtaSection() {
  return (
    <section
      aria-labelledby="final-cta-heading"
      className="bg-white py-16 sm:py-20"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-slate-950 px-6 py-10 text-center text-white shadow-sm sm:px-12 sm:py-12">
          <h2
            id="final-cta-heading"
            className="text-2xl font-semibold tracking-tight sm:text-3xl"
          >
            See where your LLM spend actually goes
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Configure your AI workloads manually or describe them in plain English
            to uncover verified model, caching, batch, and routing savings—with no
            signup and no API keys.
          </p>
          <div className="mt-7 flex justify-center">
            <Link
              href="/optimizer"
              className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400"
            >
              <span>Calculate my savings</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
