import type { SanitizedPublicReport } from "@/lib/reports/sanitize";
import type { RequestedLeadAction } from "@/lib/db/repository";
import { escapeHtml } from "@/lib/utils/url";

function formatUsdEmail(amount: number): string {
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function buildReportEmailContent(params: {
  report: SanitizedPublicReport;
  reportUrl: string;
  requestedAction: RequestedLeadAction;
  recipientName?: string | null;
}) {
  const { report, reportUrl, requestedAction, recipientName } = params;
  const safeName = recipientName?.trim()
    ? escapeHtml(recipientName.trim())
    : null;
  const safeUrl = escapeHtml(reportUrl);

  const subject =
    requestedAction === "price_drop_alert"
      ? "TokenWise Price-Drop Alert Confirmation & Snapshot"
      : "Your TokenWise LLM Cost Optimization Report";

  const topOpportunities: string[] = [];
  if (report.levers.downgradeSavingsUsd > 0.01) {
    topOpportunities.push(
      `Model sizing & downgrade: ${formatUsdEmail(report.levers.downgradeSavingsUsd)}/mo`,
    );
  }
  if (report.levers.cachingSavingsUsd > 0.01) {
    topOpportunities.push(
      `Prompt caching: ${formatUsdEmail(report.levers.cachingSavingsUsd)}/mo`,
    );
  }
  if (report.levers.batchSavingsUsd > 0.01) {
    topOpportunities.push(
      `24h batch processing: ${formatUsdEmail(report.levers.batchSavingsUsd)}/mo`,
    );
  }
  if (report.levers.routingSavingsUsd > 0.01) {
    topOpportunities.push(
      `Intelligent routing: ${formatUsdEmail(report.levers.routingSavingsUsd)}/mo`,
    );
  }
  if (topOpportunities.length === 0) {
    topOpportunities.push(
      "Current workload stack is already near cost-optimal under your selected quality constraints.",
    );
  }

  const nextStepsText =
    requestedAction === "meterline_consult"
      ? "You asked to explore Meterline's optional 20% committed-capacity model on remaining post-optimization spend. Review the breakdown in your report first and validate recommended models against 50–200 production traces."
      : requestedAction === "price_drop_alert"
        ? "We saved your workload snapshot so future price updates can be compared against your current baseline."
        : "Replay 50–200 representative production traces against your recommended models before deploying switches, and enable prefix caching / async batch queues where flagged.";

  const greetingHtml = safeName ? `Hi ${safeName},` : "Hello,";
  const greetingText = recipientName?.trim()
    ? `Hi ${recipientName.trim()},`
    : "Hello,";

  const opportunitiesHtml = topOpportunities
    .map((item) => `<li style="margin:6px 0;color:#334155;">${escapeHtml(item)}</li>`)
    .join("");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:24px;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
    <tr>
      <td style="padding:24px 28px;border-bottom:1px solid #e2e8f0;background:#0f172a;color:#ffffff;">
        <div style="font-size:18px;font-weight:700;letter-spacing:-0.01em;">TokenWise <span style="color:#5eead4;font-weight:500;font-size:13px;">by Meterline</span></div>
        <div style="margin-top:4px;font-size:12px;color:#cbd5e1;">Smarter models. Lower costs.</div>
      </td>
    </tr>
    <tr>
      <td style="padding:24px 28px;">
        <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155;">${greetingHtml}</p>
        <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#334155;">Here is your deterministic TokenWise optimization summary (pricing verified ${escapeHtml(report.pricingVerifiedDate)}):</p>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:20px;border:1px solid #cbd5e1;border-radius:12px;background:#f8fafc;">
          <tr>
            <td style="padding:14px 16px;border-bottom:1px solid #e2e8f0;">
              <div style="font-size:11px;text-transform:uppercase;color:#64748b;font-weight:600;">Current monthly spend</div>
              <div style="font-size:18px;font-weight:700;color:#0f172a;margin-top:2px;">${formatUsdEmail(report.baselineMonthlyUsd)}</div>
            </td>
            <td style="padding:14px 16px;border-bottom:1px solid #e2e8f0;">
              <div style="font-size:11px;text-transform:uppercase;color:#64748b;font-weight:600;">Optimized monthly spend</div>
              <div style="font-size:18px;font-weight:700;color:#0f172a;margin-top:2px;">${formatUsdEmail(report.optimizedMonthlyUsd)}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:14px 16px;background:#f0fdfa;">
              <div style="font-size:11px;text-transform:uppercase;color:#0f766e;font-weight:600;">Estimated monthly savings</div>
              <div style="font-size:20px;font-weight:700;color:#115e59;margin-top:2px;">${formatUsdEmail(report.monthlySavingsUsd)} (${report.savingsPercent.toFixed(1)}%)</div>
            </td>
            <td style="padding:14px 16px;background:#f0fdfa;">
              <div style="font-size:11px;text-transform:uppercase;color:#0f766e;font-weight:600;">Estimated annual savings</div>
              <div style="font-size:20px;font-weight:700;color:#115e59;margin-top:2px;">${formatUsdEmail(report.annualSavingsUsd)}/yr</div>
            </td>
          </tr>
        </table>

        <p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#0f172a;">Main optimization opportunities (standard levers):</p>
        <ul style="margin:0 0 18px;padding-left:20px;font-size:13px;line-height:1.5;">
          ${opportunitiesHtml}
        </ul>

        <div style="margin:0 0 20px;padding:12px 14px;border-radius:10px;background:#f1f5f9;font-size:12px;line-height:1.5;color:#334155;">
          <strong>Optional Meterline Commercial Scenario (separate estimate):</strong> Assuming a flat 20% committed-capacity discount strictly on remaining optimized spend reduces monthly spend to <strong>${formatUsdEmail(report.meterlineScenario.spendWithMeterlineUsd)}</strong> (adding ${formatUsdEmail(report.meterlineScenario.meterlineMonthlyDiscountUsd)}/mo). This optional fictional commercial scenario is an estimate, not a binding quote.
        </div>

        <div style="margin:0 0 20px;">
          <a href="${safeUrl}" style="display:inline-block;padding:12px 20px;border-radius:8px;background:#0f766e;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;">View Shareable Report</a>
        </div>

        <p style="margin:0 0 12px;font-size:13px;line-height:1.6;color:#334155;"><strong>Next steps:</strong> ${escapeHtml(nextStepsText)}</p>
        <p style="margin:0;font-size:11px;line-height:1.5;color:#64748b;border-top:1px solid #e2e8f0;padding-top:14px;">
          Estimate disclaimer: Calculations reflect published provider rates verified on ${escapeHtml(report.pricingVerifiedDate)}. Public report links contain sanitized generic workload labels only and strip emails and company names.
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    `TokenWise by Meterline — Smarter models. Lower costs.`,
    "",
    greetingText,
    "",
    `Pricing verified: ${report.pricingVerifiedDate}`,
    `Current monthly spend: ${formatUsdEmail(report.baselineMonthlyUsd)}`,
    `Optimized monthly spend (standard): ${formatUsdEmail(report.optimizedMonthlyUsd)}`,
    `Estimated monthly savings: ${formatUsdEmail(report.monthlySavingsUsd)} (${report.savingsPercent.toFixed(1)}%)`,
    `Estimated annual savings: ${formatUsdEmail(report.annualSavingsUsd)}/yr`,
    "",
    `Optional Meterline 20% commercial scenario (separate estimate): ${formatUsdEmail(report.meterlineScenario.spendWithMeterlineUsd)}/mo`,
    "",
    `Main optimization opportunities:`,
    ...topOpportunities.map((o) => `- ${o}`),
    "",
    `View shareable report: ${reportUrl}`,
    "",
    `Next steps: ${nextStepsText}`,
    "",
    `Disclaimer: Savings are deterministic estimates from published provider rates, not guarantees. Validate model changes on production traces.`,
  ].join("\n");

  return { subject, html, text };
}
