import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function BrandMark() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white shadow-xs"
        aria-hidden="true"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M4 7.5C4 6.11929 5.11929 5 6.5 5H17.5C18.8807 5 20 6.11929 20 7.5V9.5C20 10.8807 18.8807 12 17.5 12H12V19"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="17" cy="17" r="2.5" fill="#14B8A6" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-base font-semibold tracking-tight text-slate-900">
          TokenWise
        </span>
        <span className="text-[11px] font-medium text-slate-500">
          by Meterline
        </span>
      </span>
    </span>
  );
}

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <Link
          href="/"
          className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
          aria-label="TokenWise home"
        >
          <BrandMark />
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex"
        >
          <Link
            href="/#how-it-works"
            className="rounded-sm transition-colors hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
          >
            How it works
          </Link>
          <Link
            href="/#methodology"
            className="rounded-sm transition-colors hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
          >
            Methodology
          </Link>
          <Link
            href="/#faq"
            className="rounded-sm transition-colors hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
          >
            FAQ
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-3">
          <Link
            href="/optimizer"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 sm:px-4 sm:text-sm"
          >
            <span>Calculate my savings</span>
            <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Compact mobile section jump bar to keep navigation accessible without JS drawer */}
      <nav
        aria-label="Mobile section navigation"
        className="flex items-center justify-center gap-5 border-t border-slate-100 bg-slate-50/70 px-4 py-2 text-xs font-medium text-slate-600 md:hidden"
      >
        <Link
          href="/#how-it-works"
          className="rounded-sm py-0.5 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-teal-700"
        >
          How it works
        </Link>
        <Link
          href="/#methodology"
          className="rounded-sm py-0.5 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-teal-700"
        >
          Methodology
        </Link>
        <Link
          href="/#faq"
          className="rounded-sm py-0.5 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-teal-700"
        >
          FAQ
        </Link>
      </nav>
    </header>
  );
}
