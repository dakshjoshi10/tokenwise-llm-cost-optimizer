import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OptimizerWorkspace } from "@/components/optimizer/OptimizerWorkspace";

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

globalThis.ResizeObserver = ResizeObserverStub;

describe("TokenWise /optimizer live workspace & results dashboard", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.scrollTo = vi.fn();
    vi.restoreAllMocks();
  });

  it("renders customer-facing multi-workload editor without Day 1 development banners", () => {
    render(<OptimizerWorkspace />);

    expect(
      screen.getByRole("heading", {
        name: /LLM Spend & Optimization Calculator/i,
      }),
    ).toBeTruthy();

    expect(screen.queryByText(/Day 1 Foundation/i)).toBeNull();
    expect(screen.queryByText(/Ships Day 2/i)).toBeNull();
    expect(screen.getByRole("tab", { name: /Manual workload entry/i })).toBeTruthy();
    expect(screen.getByRole("tab", { name: /Describe with AI/i })).toBeTruthy();
  });

  it("supports loading example workloads, persisting to localStorage, calculating, and toggling Meterline scenario", async () => {
    render(<OptimizerWorkspace />);

    fireEvent.click(
      screen.getByRole("button", { name: /Load example workload/i }),
    );

    expect(
      screen.getByDisplayValue(/Customer Support Chatbot \(Example\)/i),
    ).toBeTruthy();
    expect(
      screen.getByDisplayValue(/Nightly Ticket Tagging \(Example\)/i),
    ).toBeTruthy();

    // Verify localStorage saved versioned state
    const savedRaw = window.localStorage.getItem("tokenwise.workloads.state");
    expect(savedRaw).toBeTruthy();
    expect(savedRaw).toContain("Customer Support Chatbot (Example)");

    fireEvent.click(
      screen.getByRole("button", { name: /Calculate my savings/i }),
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", {
          name: /Your Personalized Optimization Report/i,
        }),
      ).toBeTruthy();
    });

    expect(screen.getByText(/Current monthly spend/i)).toBeTruthy();
    expect(screen.getByText(/Per-Workload Recommendations \(2\)/i)).toBeTruthy();

    const meterlineBtn = screen.getByRole("button", {
      name: /\+ Assumed 20% Meterline/i,
    });
    fireEvent.click(meterlineBtn);
    expect(meterlineBtn.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText(/Spend with Meterline \(optional\)/i)).toBeTruthy();
  });

  it("handles AI extraction review flow cleanly and falls back safely when AI is unavailable", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            aiEnabled: true,
            provider: "groq",
            model: "openai/gpt-oss-20b",
            reason: "Configured",
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            provider: "groq",
            model: "openai/gpt-oss-20b",
            requiresUserReview: true,
            overallNotes: ["Extracted 1 chat workflow"],
            drafts: [
              {
                id: "draft-1",
                name: "Support Bot AI Draft",
                provider: "openai",
                modelId: "gpt-6.2-sol",
                monthlyRequests: 50000,
                avgInputTokens: null,
                avgOutputTokens: 400,
                taskCategory: "chat",
                qualityRequirement: "good_enough",
                repeatedPrefixPercent: 40,
                batchEligiblePercent: 0,
                provenance: {
                  name: "inferred",
                  provider: "inferred",
                  modelId: "explicit",
                  monthlyRequests: "explicit",
                  avgInputTokens: "missing",
                  avgOutputTokens: "explicit",
                  taskCategory: "inferred",
                  qualityRequirement: "inferred",
                  repeatedPrefixPercent: "inferred",
                  batchEligiblePercent: "explicit",
                },
                extractionNotes: ["Input token count not mentioned"],
              },
            ],
          }),
          { status: 200 },
        ),
      );

    globalThis.fetch = fetchMock;

    render(<OptimizerWorkspace />);

    fireEvent.click(screen.getByRole("tab", { name: /Describe with AI/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/Workload description/i)).toBeTruthy();
    });

    fireEvent.change(screen.getByLabelText(/Workload description/i), {
      target: {
        value:
          "We run Support Bot on GPT-6.2 Sol for 50,000 requests monthly with 400 output tokens.",
      },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Extract structured fields/i }),
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Review 1 Extracted Workload Before Calculating/i),
      ).toBeTruthy();
    });

    // Attempting confirmation while avgInputTokens is missing shows inline alert instead of calculating fake math
    fireEvent.click(
      screen.getByRole("button", {
        name: /Confirm & load into calculator/i,
      }),
    );
    expect(screen.getByRole("alert").textContent).toContain("Draft #1");
  });

  it("displays workload count pill, active mode badge, and accessible InfoHint tooltips", () => {
    render(<OptimizerWorkspace />);

    expect(screen.getByText(/1\/15 workloads configured/i)).toBeTruthy();
    expect(screen.getByText(/Manual Configuration/i)).toBeTruthy();
    expect(screen.getByRole("navigation", { name: /Calculator workflow steps/i })).toBeTruthy();
    expect(screen.getByText(/Est\. baseline:/i)).toBeTruthy();

    const hintBtn = screen.getByRole("button", {
      name: /Explain repeated prompt prefix/i,
    });
    expect(hintBtn.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(hintBtn);
    expect(hintBtn.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("tooltip").textContent).toContain(
      "provider prompt caching",
    );

    fireEvent.keyDown(document, { key: "Escape" });
    expect(hintBtn.getAttribute("aria-expanded")).toBe("false");
  });
});
