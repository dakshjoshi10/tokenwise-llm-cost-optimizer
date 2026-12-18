import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import OptimizerFoundationPage from "@/app/optimizer/page";

describe("TokenWise /optimizer Day 1 foundation page", () => {
  it("clearly indicates Day 1 status and displays verified vs excluded models", () => {
    render(<OptimizerFoundationPage />);

    expect(
      screen.getByText(/Day 1 Foundation — Interactive Calculator Ships Day 2/i),
    ).toBeTruthy();

    expect(screen.getByText("gpt-6.3-astra")).toBeTruthy();
    expect(screen.getByText("claude-opus-5-5")).toBeTruthy();
    expect(screen.getByText("gemini-4-carbon")).toBeTruthy();
    expect(screen.getByText("mistral-large-4-0")).toBeTruthy();
    expect(screen.getByText("deepseek-v4-pro")).toBeTruthy();
    expect(screen.getByText("openai/gpt-oss-120b")).toBeTruthy();
    expect(screen.getByText("moonshotai/Kimi-K3.1-Pro")).toBeTruthy();

    expect(
      screen.getByText(/Excluded \/ Unverified Entries/i),
    ).toBeTruthy();
  });
});
