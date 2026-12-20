import Link from "next/link";
import { BrandMark } from "@/components/layout/Navbar";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-3">
            <BrandMark />
            <p className="max-w-xs text-sm leading-relaxed text-slate-600">
              Free LLM cost analysis and deterministic optimization planning.
              Built for engineering teams evaluating model selection, caching,
              batching, and routing.
            </p>
          </div>

          <div className="space-y-2.5">
            <h2 className="text-xs font-semibold tracking-wider text-slate-900 uppercase">
              Product &amp; Methodology
            </h2>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link
                  href="/#how-it-works"
                  className="hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-teal-700"
                >
                  How it works
                </Link>
              </li>
              <li>
                <Link
                  href="/#methodology"
                  className="hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-teal-700"
                >
                  Pricing &amp; quality methodology
                </Link>
              </li>
              <li>
                <Link
                  href="/#faq"
                  className="hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-teal-700"
                >
                  Frequently asked questions
                </Link>
              </li>
              <li>
                <Link
                  href="/optimizer"
                  className="hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-teal-700"
                >
                  Cost calculator
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h2 className="text-xs font-semibold tracking-wider text-slate-900 uppercase">
              Privacy &amp; Disclosure
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              No provider API keys are ever requested. Manual workload entries
              stay in your browser; plain-English descriptions are processed
              server-side only when you run AI extraction.
            </p>
            <p className="text-xs leading-relaxed text-slate-500">
              Meterline is a fictional company created for the Credex Round 1
              Web Development assessment. All savings previews on this page use
              illustrative sample data.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>TokenWise by Meterline — Pricing verified 2026-12-18.</p>
          <p>Independent analysis. No provider endorsements implied.</p>
        </div>
      </div>
    </footer>
  );
}
