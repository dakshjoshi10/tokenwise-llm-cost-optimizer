import type { SanitizedPublicReport } from "@/lib/reports/sanitize";

function formatCompactUsd(amount: number): string {
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: amount >= 100 ? 0 : 2,
    maximumFractionDigits: amount >= 100 ? 0 : 2,
  });
}

/**
 * Pure Satori-compatible JSX tree for 1200x630 Open Graph preview images.
 * Consumes ONLY sanitized public metrics — never private lead data.
 */
export function renderReportOgElement(report: SanitizedPublicReport | null) {
  if (!report) {
    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background: "#0f172a",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            fontSize: "28px",
            fontWeight: 700,
          }}
        >
          <span>TokenWise</span>
          <span style={{ color: "#5eead4", fontSize: "20px", fontWeight: 500 }}>
            by Meterline
          </span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ fontSize: "52px", fontWeight: 700, lineHeight: 1.15 }}>
            Smarter models. Lower costs.
          </div>
          <div style={{ fontSize: "24px", color: "#cbd5e1" }}>
            Deterministic LLM cost analysis across 6+ providers with no signup
            required.
          </div>
        </div>
        <div style={{ fontSize: "18px", color: "#94a3b8" }}>
          TokenWise Cost Optimization &amp; Intelligence Platform
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "52px 64px",
        background: "#ffffff",
        color: "#0f172a",
        fontFamily: "sans-serif",
      }}
    >
      {/* Top Bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <div
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "10px",
              background: "#0f172a",
              color: "#5eead4",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "24px",
              fontWeight: 700,
            }}
          >
            T
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "26px", fontWeight: 700 }}>TokenWise</span>
            <span style={{ fontSize: "15px", color: "#475569" }}>
              by Meterline · Smarter models. Lower costs.
            </span>
          </div>
        </div>

        <div
          style={{
            padding: "8px 16px",
            borderRadius: "999px",
            background: "#f0fdfa",
            border: "1px solid #99f6e4",
            color: "#115e59",
            fontSize: "16px",
            fontWeight: 600,
          }}
        >
          Estimated Optimization Report
        </div>
      </div>

      {/* Main Headline Metrics */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "20px",
          padding: "32px 36px",
          borderRadius: "20px",
          background: "#080F1E",
          color: "#ffffff",
        }}
      >
        <div style={{ fontSize: "20px", color: "#99f6e4", fontWeight: 600 }}>
          {`Estimated Cost Reduction Across ${report.workloads.length} ${report.workloads.length === 1 ? "Workload" : "Workloads"}`}
        </div>

        <div style={{ display: "flex", gap: "48px", alignItems: "flex-end" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "16px", color: "#cbd5e1" }}>
              Estimated monthly savings
            </span>
            <span style={{ fontSize: "58px", fontWeight: 700, color: "#34D399" }}>
              {`${formatCompactUsd(report.monthlySavingsUsd)}/mo`}
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "16px", color: "#cbd5e1" }}>
              Estimated annual savings
            </span>
            <span style={{ fontSize: "42px", fontWeight: 700, color: "#ffffff" }}>
              {`${formatCompactUsd(report.annualSavingsUsd)}/yr`}
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "16px", color: "#cbd5e1" }}>
              Spend reduction
            </span>
            <span style={{ fontSize: "42px", fontWeight: 700, color: "#ffffff" }}>
              {`${report.savingsPercent.toFixed(1)}%`}
            </span>
          </div>
        </div>

        <div style={{ fontSize: "18px", color: "#cbd5e1" }}>
          {`Baseline ${formatCompactUsd(report.baselineMonthlyUsd)}/mo -> Optimized ${formatCompactUsd(report.optimizedMonthlyUsd)}/mo (before optional Meterline scenario)`}
        </div>
      </div>

      {/* Footer */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: "16px",
          color: "#64748b",
        }}
      >
        <span>
          {`Deterministic estimates · Pricing verified ${report.pricingVerifiedDate}`}
        </span>
        <span>Personal identifiers omitted</span>
      </div>
    </div>
  );
}
