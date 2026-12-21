import type { Metadata } from "next";
import type { PublicReportLookupOutcome } from "@/lib/reports/report-service";
import { buildPublicReportUrl } from "@/lib/utils/url";

function formatUsdTitle(amount: number): string {
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: amount >= 100 ? 0 : 2,
    maximumFractionDigits: amount >= 100 ? 0 : 2,
  });
}

/**
 * Pure metadata builder for `/report/[id]` backed strictly by stored
 * sanitized snapshots and trusted canonical origin config.
 */
export function buildReportMetadata(
  publicId: string,
  lookup: PublicReportLookupOutcome,
  env: Record<string, string | undefined> = process.env,
): Metadata {
  if (lookup.status !== "found") {
    return {
      title: "Optimization Report Unavailable — TokenWise by Meterline",
      description:
        "This TokenWise LLM cost optimization report could not be found or is no longer publicly available.",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const { report } = lookup;
  const monthlySaved = formatUsdTitle(report.monthlySavingsUsd);
  const annualSaved = formatUsdTitle(report.annualSavingsUsd);
  const baseline = formatUsdTitle(report.baselineMonthlyUsd);
  const optimized = formatUsdTitle(report.optimizedMonthlyUsd);

  const reportUrl = buildPublicReportUrl(publicId, env);
  const ogImageUrl = `${reportUrl}/opengraph-image`;

  const title =
    report.monthlySavingsUsd > 0.01
      ? `TokenWise Report: Save ${monthlySaved}/mo (${annualSaved}/yr)`
      : `TokenWise Cost Analysis: ${baseline}/mo Current Stack`;

  const description =
    report.monthlySavingsUsd > 0.01
      ? `Deterministic LLM cost breakdown across ${report.workloads.length} workload(s): reduce monthly spend from ${baseline} to ${optimized} (${report.savingsPercent.toFixed(1)}% savings estimate).`
      : `Deterministic LLM cost analysis across ${report.workloads.length} workload(s) at ${baseline}/mo verified against published provider pricing.`;

  return {
    title,
    description,
    alternates: {
      canonical: reportUrl,
    },
    robots: {
      index: false,
      follow: false,
    },
    openGraph: {
      title,
      description,
      url: reportUrl,
      type: "website",
      siteName: "TokenWise by Meterline",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `TokenWise cost optimization summary showing ${monthlySaved} monthly savings`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}
