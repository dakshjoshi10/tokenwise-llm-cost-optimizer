"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  Share2,
} from "lucide-react";
import type { OptimizationReport } from "@/lib/optimization/types";

export interface SavedShareInfo {
  publicId: string;
  shareUrl: string;
  isLocalOrigin: boolean;
}

interface ShareReportCardProps {
  report: OptimizationReport;
  savedShare: SavedShareInfo | null;
  onReportSaved: (info: SavedShareInfo) => void;
  idempotencyKey: string;
}

export function ShareReportCard({
  report,
  savedShare,
  onReportSaved,
  idempotencyKey,
}: ShareReportCardProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleGenerateShareLink = async () => {
    setIsCreating(true);
    setErrorMsg(null);

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workloads: report.workloadResults.map((w) => w.workload),
          assumptions: report.assumptions,
          idempotencyKey,
        }),
      });

      const payload = (await response.json()) as {
        publicId?: string;
        shareUrl?: string;
        isLocalOrigin?: boolean;
        error?: string;
      };

      if (!response.ok || !payload.publicId || !payload.shareUrl) {
        setErrorMsg(
          payload.error ??
            "Public report saving is temporarily unavailable. Your local results remain active.",
        );
        return;
      }

      onReportSaved({
        publicId: payload.publicId,
        shareUrl: payload.shareUrl,
        isLocalOrigin: Boolean(payload.isLocalOrigin),
      });
    } catch {
      setErrorMsg(
        "Network error while creating shareable report. Your local calculation remains intact.",
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleCopyUrl = async () => {
    if (!savedShare) return;
    try {
      await navigator.clipboard.writeText(savedShare.shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setErrorMsg("Clipboard access unavailable in this browser.");
    }
  };

  const handleNativeShare = async () => {
    if (!savedShare || typeof navigator.share !== "function") return;
    try {
      await navigator.share({
        title: "TokenWise LLM Cost Optimization Report",
        text: `Estimated monthly LLM savings: $${report.monthlySavingsUsd.toFixed(2)}/mo`,
        url: savedShare.shareUrl,
      });
    } catch {
      // User dismissed native share sheet
    }
  };

  return (
    <section
      aria-label="Share sanitized public report"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800">
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Shareable Public Snapshot (No Email Required)</span>
          </div>
          <h3 className="mt-1 text-base font-semibold text-slate-950">
            Generate a PII-free link for teammates or stakeholders
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Publishing creates an immutable snapshot containing models, volumes,
            and deterministic savings using generic workload labels (
            <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-800">
              Workload 1 — Chat
            </code>
            ). Emails, company names, and custom workload names are stripped.
            Anyone with the link can view it.
          </p>
        </div>

        {!savedShare ? (
          <button
            type="button"
            disabled={isCreating}
            onClick={handleGenerateShareLink}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-teal-700"
          >
            {isCreating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>Generating link...</span>
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Generate shareable link</span>
              </>
            )}
          </button>
        ) : (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyUrl}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-teal-700"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                  <span>Copied link</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy link</span>
                </>
              )}
            </button>

            {typeof navigator !== "undefined" &&
              typeof navigator.share === "function" && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-teal-700"
                >
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Share</span>
                </button>
              )}

            <Link
              href={`/report/${savedShare.publicId}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-teal-700"
            >
              <span>Open public report</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>

      {savedShare && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50/60 px-3.5 py-2.5 text-xs">
          <code className="break-all font-mono text-teal-950">
            {savedShare.shareUrl}
          </code>
          {savedShare.isLocalOrigin && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-medium text-amber-900">
              Local URL (deploy for external social previews)
            </span>
          )}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <span>{errorMsg}</span>
        </div>
      )}
    </section>
  );
}
