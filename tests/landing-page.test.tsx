import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HomePage from "@/app/page";
import nextConfig from "../next.config";

describe("TokenWise Day 1 landing page", () => {
  it("renders the required hero headline, subheadline word limits, and /optimizer CTAs", () => {
    render(<HomePage />);

    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading.textContent).toBe("Smarter models. Lower costs.");
    expect(heading.textContent?.trim().split(/\s+/).length).toBeLessThanOrEqual(10);

    const subheadline = screen.getByText(
      /Discover where your LLM budget goes and find cheaper models/i,
    );
    expect(subheadline.textContent?.trim().split(/\s+/).length).toBeLessThanOrEqual(25);

    const ctaLinks = screen.getAllByRole("link", {
      name: /Calculate my savings/i,
    });
    expect(ctaLinks.length).toBeGreaterThanOrEqual(2);
    for (const link of ctaLinks) {
      expect(link.getAttribute("href")).toBe("/optimizer");
    }
  });

  it("labels the hero report preview explicitly as illustrative sample data with reconciled figures", () => {
    render(<HomePage />);
    expect(screen.getAllByText(/Illustrative sample data/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Not verified customer results or guaranteed savings/i)).toBeTruthy();
    expect(screen.getByText(/Potential annual savings/i)).toBeTruthy();
    expect(screen.getByText(/\$252\.50\/mo/)).toBeTruthy();
    expect(screen.getAllByText(/\$1,418\/mo/).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/\$17,016/)).toBeTruthy();
  });

  it("renders all six required provider categories and five FAQ questions", () => {
    render(<HomePage />);

    for (const provider of [
      "OpenAI",
      "Anthropic",
      "Google Gemini",
      "Mistral",
      "DeepSeek",
      "Hosted Open-Weight (Groq & Together)",
    ]) {
      expect(screen.getByRole("heading", { name: provider })).toBeTruthy();
    }

    for (const question of [
      "Is my data stored?",
      "How accurate is this?",
      "Do I need to provide my API keys?",
      "Will switching models affect output quality?",
      "Is TokenWise free to use?",
    ]) {
      expect(screen.getByText(question)).toBeTruthy();
    }
  });

  it("exposes accessible mobile navigation drawer toggle and strict security headers", async () => {
    render(<HomePage />);

    const menuBtn = screen.getByRole("button", {
      name: /Open navigation menu/i,
    });
    expect(menuBtn.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(menuBtn);
    expect(menuBtn.getAttribute("aria-expanded")).toBe("true");
    const mobileNav = screen.getByRole("navigation", {
      name: /Mobile navigation/i,
    });
    expect(mobileNav.textContent).toContain("Providers");
    expect(mobileNav.textContent).toContain("Methodology");

    const rules = await nextConfig.headers?.();
    const headerNames =
      rules?.[0]?.headers.map((h) => h.key.toLowerCase()) ?? [];
    expect(headerNames).toContain("x-content-type-options");
    expect(headerNames).toContain("x-frame-options");
    expect(headerNames).toContain("referrer-policy");
    expect(headerNames).toContain("permissions-policy");
  });

  it("renders interactive deterministic scenario demo cleanly without stale 'planned' copy", () => {
    render(<HomePage />);

    // Confirm stale Day 1 "planned" statements were removed
    expect(screen.queryByText(/when intake launches/i)).toBeNull();
    expect(screen.queryByText(/An LLM is planned solely/i)).toBeNull();
    expect(screen.queryByText(/Database persistence for optional shareable report URLs is planned separately/i)).toBeNull();

    // Interactive scenario preset switching updates deterministic math & calculator link
    const ragTab = screen.getByRole("tab", { name: /RAG Assistant/i });
    fireEvent.click(ragTab);
    expect(ragTab.getAttribute("aria-selected")).toBe("true");
    const presetLink = screen.getByRole("link", {
      name: /Customize this scenario in calculator/i,
    });
    expect(presetLink.getAttribute("href")).toBe("/optimizer?preset=rag_assistant");
  });
});
