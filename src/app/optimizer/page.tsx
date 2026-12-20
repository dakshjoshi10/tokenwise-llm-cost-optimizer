import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { OptimizerWorkspace } from "@/components/optimizer/OptimizerWorkspace";

export const metadata: Metadata = {
  title: "LLM Spend & Optimization Calculator — TokenWise by Meterline",
  description:
    "Analyze your production LLM workloads across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq, and Together AI to find deterministic cost savings.",
};

export default function OptimizerPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50/40">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <Link
          href="/"
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to overview</span>
        </Link>

        <OptimizerWorkspace />
      </main>
      <Footer />
    </div>
  );
}
