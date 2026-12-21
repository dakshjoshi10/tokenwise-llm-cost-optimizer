import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LeadCaptureCard } from "@/components/results/LeadCaptureCard";
import { PublicReportView } from "@/components/results/PublicReportView";
import { ShareReportCard } from "@/components/results/ShareReportCard";
import { calculateOptimizationReport } from "@/lib/optimization";
import { sanitizeReportForPublic } from "@/lib/reports/sanitize";

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

globalThis.ResizeObserver = ResizeObserverStub;

const EXAMPLE_WORKLOADS = [
  {
    id: "wl-ui-1",
    name: "Secret Client Corp Chatbot",
    provider: "openai" as const,
    modelId: "gpt-6.2-sol",
    monthlyRequests: 150_000,
    avgInputTokens: 2_000,
    avgOutputTokens: 500,
    taskCategory: "chat" as const,
    qualityRequirement: "good_enough" as const,
    repeatedPrefixPercent: 40,
    batchEligiblePercent: 0,
  },
];

describe("Public Report UI, Share Card & Lead Capture", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders read-only sanitized PublicReportView without custom confidential names", () => {
    const raw = calculateOptimizationReport(EXAMPLE_WORKLOADS);
    const sanitized = sanitizeReportForPublic(raw, {
      publicId: "publicViewTest12",
      createdAt: "2026-12-21T10:00:00Z",
    });

    render(<PublicReportView report={sanitized} />);

    expect(
      screen.getByRole("heading", {
        name: /TokenWise LLM Optimization Report/i,
      }),
    ).toBeTruthy();
    expect(screen.getAllByText(/Workload 1 — Chat/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Secret Client Corp Chatbot/i)).toBeNull();
    expect(
      screen.getByRole("link", { name: /Calculate your own savings/i }),
    ).toBeTruthy();
  });

  it("submits LeadCaptureCard with empty spend band, preserves report on failed email, and exposes retry", async () => {
    const report = calculateOptimizationReport(EXAMPLE_WORKLOADS);
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            leadSaved: true,
            emailStatus: "failed",
            reportPublicId: "savedReport12345",
            shareUrl: "http://localhost:3000/report/savedReport12345",
            isLocalOrigin: true,
            message: "Report saved, but Resend rejected sender.",
          }),
          { status: 201 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            leadSaved: true,
            emailStatus: "accepted",
            providerMessageId: "re_ok_1",
            reportPublicId: "savedReport12345",
            shareUrl: "http://localhost:3000/report/savedReport12345",
            isLocalOrigin: true,
            message: "Report saved and email accepted by Resend.",
          }),
          { status: 201 },
        ),
      );
    globalThis.fetch = fetchMock;

    const onSaved = vi.fn();
    render(
      <LeadCaptureCard
        report={report}
        savedShare={null}
        onReportSaved={onSaved}
      />,
    );

    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: "cto@example.com" },
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(
      screen.getByRole("button", { name: /Discuss savings with Meterline/i }),
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Report saved, email delivery pending or failed/i),
      ).toBeTruthy();
    });
    expect(onSaved).toHaveBeenCalledTimes(1);

    fireEvent.click(
      screen.getByRole("button", { name: /Retry email delivery/i }),
    );
    await waitFor(() => {
      expect(
        screen.getAllByText(/Report saved and email accepted by Resend/i).length,
      ).toBeGreaterThan(0);
    });
  });

  it("generates shareable public link cleanly on ShareReportCard", async () => {
    const report = calculateOptimizationReport(EXAMPLE_WORKLOADS);
    const onSaved = vi.fn();

    globalThis.fetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          publicId: "shareableId12345",
          shareUrl: "http://localhost:3000/report/shareableId12345",
          isLocalOrigin: true,
        }),
        { status: 201 },
      ),
    );

    render(
      <ShareReportCard
        report={report}
        savedShare={null}
        idempotencyKey="rpt-key-1"
        onReportSaved={onSaved}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Generate shareable link/i }),
    );

    await waitFor(() => {
      expect(onSaved).toHaveBeenCalledWith({
        publicId: "shareableId12345",
        shareUrl: "http://localhost:3000/report/shareableId12345",
        isLocalOrigin: true,
      });
    });
  });
});
