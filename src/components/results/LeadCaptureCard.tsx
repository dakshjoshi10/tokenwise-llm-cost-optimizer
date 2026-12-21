"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ExternalLink,
  Layers,
  Loader2,
  Mail,
  RefreshCw,
} from "lucide-react";
import type { OptimizationReport } from "@/lib/optimization/types";
import {
  LeadFormSchema,
  SPEND_BAND_OPTIONS,
} from "@/lib/validation/lead";
import type { z } from "zod";
import type { SavedShareInfo } from "@/components/results/ShareReportCard";
import { formatUsdExact } from "@/components/results/format";

type LeadFormValues = z.input<typeof LeadFormSchema>;

interface LeadCaptureCardProps {
  report: OptimizationReport;
  savedShare: SavedShareInfo | null;
  onReportSaved: (info: SavedShareInfo) => void;
}

interface SubmissionOutcome {
  leadSaved: boolean;
  emailStatus: "accepted" | "failed" | "pending";
  duplicateSuppressed?: boolean;
  shareUrl: string;
  reportPublicId: string;
  isLocalOrigin: boolean;
  message: string;
}

function defaultActionForTier(tier: OptimizationReport["thresholdTier"]) {
  if (tier === "high_savings") return "meterline_consult" as const;
  if (tier === "low_savings" || tier === "already_efficient") {
    return "price_drop_alert" as const;
  }
  return "email_report" as const;
}

export function LeadCaptureCard({
  report,
  savedShare,
  onReportSaved,
}: LeadCaptureCardProps) {
  const [outcome, setOutcome] = useState<SubmissionOutcome | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const defaultAction = defaultActionForTier(report.thresholdTier);
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<LeadFormValues>({
    resolver: zodResolver(LeadFormSchema),
    defaultValues: {
      name: "",
      email: "",
      companyName: "",
      role: "",
      monthlySpendBand: undefined,
      requestedAction: defaultAction,
      consentAccepted: undefined,
    },
  });

  const submitPayload = async (values: LeadFormValues) => {
    setSubmitError(null);
    const activeReportId = savedShare?.publicId ?? outcome?.reportPublicId;

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(activeReportId
            ? { reportPublicId: activeReportId }
            : {
                workloads: report.workloadResults.map((w) => w.workload),
                assumptions: report.assumptions,
              }),
          name: values.name || "",
          email: values.email,
          companyName: values.companyName || "",
          role: values.role || "",
          monthlySpendBand: values.monthlySpendBand || null,
          requestedAction: values.requestedAction ?? defaultAction,
          consentAccepted: values.consentAccepted,
        }),
      });

      const payload = (await response.json()) as Partial<SubmissionOutcome> & {
        error?: string;
      };

      if (!payload.leadSaved) {
        setSubmitError(
          payload.error ??
            "Could not save your request right now. Your local calculation remains available above.",
        );
        return;
      }

      if (payload.reportPublicId && payload.shareUrl) {
        onReportSaved({
          publicId: payload.reportPublicId,
          shareUrl: payload.shareUrl,
          isLocalOrigin: Boolean(payload.isLocalOrigin),
        });
      }

      setOutcome({
        leadSaved: true,
        emailStatus: payload.emailStatus ?? "failed",
        duplicateSuppressed: payload.duplicateSuppressed,
        shareUrl: payload.shareUrl ?? "",
        reportPublicId: payload.reportPublicId ?? "",
        isLocalOrigin: Boolean(payload.isLocalOrigin),
        message: payload.message ?? "Saved.",
      });
    } catch {
      setSubmitError(
        "Network error while sending request. Your local optimization results remain safe.",
      );
    }
  };

  const isHigh = report.thresholdTier === "high_savings";
  const isPriceDrop =
    report.thresholdTier === "low_savings" ||
    report.thresholdTier === "already_efficient";

  return (
    <section
      aria-label="Save, email, or follow up on report"
      className={`rounded-2xl border p-5 shadow-xs sm:p-6 ${
        isHigh
          ? "border-teal-300 bg-white ring-1 ring-teal-100"
          : "border-slate-200 bg-white"
      }`}
    >
      <div className="max-w-2xl">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800">
          {isHigh ? (
            <>
              <Layers className="h-4 w-4" aria-hidden="true" />
              <span>Discuss Savings &amp; Committed Capacity with Meterline</span>
            </>
          ) : isPriceDrop ? (
            <>
              <Bell className="h-4 w-4" aria-hidden="true" />
              <span>Stack Price-Drop Alerts (Optional)</span>
            </>
          ) : (
            <>
              <Mail className="h-4 w-4" aria-hidden="true" />
              <span>Email My Optimization Report (Optional)</span>
            </>
          )}
        </div>

        <h3 className="mt-1.5 text-lg font-semibold text-slate-950">
          {isHigh
            ? `Capture ${formatUsdExact(report.monthlySavingsUsd)}/mo now — plus explore Meterline committed capacity`
            : isPriceDrop
              ? "Tell me when provider prices drop for this stack"
              : "Send this full optimization breakdown to your inbox"}
        </h3>

        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          {isHigh
            ? `With ${formatUsdExact(report.annualSavingsUsd)}/yr in structural savings identified, adding Meterline's assumed 20% committed-capacity scenario could bring combined estimated savings to ${formatUsdExact(report.meterlineScenario.annualSavingsWithMeterlineUsd)}/yr. Enter your email to receive your shareable report and optional Meterline follow-up.`
            : isPriceDrop
              ? "Because potential monthly savings are modest right now, we do not recommend rushing an engineering migration. Leave your email to save a snapshot and stay informed when rates shift."
              : "Save an immutable link to your snapshot and receive a clean summary email with your verified model recommendations. Optional company details stay private and never appear on public links."}
        </p>
      </div>

      {outcome ? (
        <div className="mt-5 space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs">
          <div className="flex items-start gap-2.5">
            {outcome.emailStatus === "accepted" ? (
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-teal-700"
                aria-hidden="true"
              />
            ) : (
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
            )}
            <div className="space-y-1">
              <p className="font-semibold text-slate-950">
                {outcome.emailStatus === "accepted"
                  ? "Report saved and email accepted by Resend"
                  : "Report saved, email delivery pending or failed"}
              </p>
              <p className="leading-relaxed text-slate-700">{outcome.message}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {outcome.reportPublicId && (
              <Link
                href={`/report/${outcome.reportPublicId}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 font-semibold text-white hover:bg-teal-800"
              >
                <span>Open saved public report</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}

            {outcome.emailStatus !== "accepted" && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => submitPayload(getValues())}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry email delivery</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(submitPayload)}
          noValidate
          className="mt-5 space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="lead-email"
                className="block text-xs font-semibold text-slate-800"
              >
                Email address <span className="text-rose-700">*</span>
              </label>
              <input
                id="lead-email"
                type="email"
                placeholder="you@company.com"
                {...register("email")}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
              {errors.email && (
                <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="lead-company"
                className="block text-xs font-semibold text-slate-800"
              >
                Company name (optional)
              </label>
              <input
                id="lead-company"
                type="text"
                placeholder="Acme AI"
                {...register("companyName")}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div>
              <label
                htmlFor="lead-role"
                className="block text-xs font-semibold text-slate-800"
              >
                Role (optional)
              </label>
              <input
                id="lead-role"
                type="text"
                placeholder="CTO / Staff Engineer"
                {...register("role")}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div>
              <label
                htmlFor="lead-spend-band"
                className="block text-xs font-semibold text-slate-800"
              >
                Monthly LLM spend (optional)
              </label>
              <select
                id="lead-spend-band"
                {...register("monthlySpendBand")}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              >
                <option value="">Select spend band...</option>
                {SPEND_BAND_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <label className="flex cursor-pointer items-start gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  {...register("consentAccepted")}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                />
                <span>
                  Send my TokenWise optimization report to this email. Public
                  report links strip personal &amp; company identifiers.
                </span>
              </label>
              {errors.consentAccepted && (
                <p role="alert" className="text-xs font-medium text-rose-700">
                  {errors.consentAccepted.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-teal-700"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Sending...</span>
                </>
              ) : (
                <span>
                  {isHigh
                    ? "Discuss savings with Meterline"
                    : isPriceDrop
                      ? "Notify me on price drops"
                      : "Email my optimization report"}
                </span>
              )}
            </button>
          </div>

          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <span>{submitError}</span>
            </div>
          )}
        </form>
      )}
    </section>
  );
}
