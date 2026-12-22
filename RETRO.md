# TokenWise — Engineering Retrospective

> **Developer Confirmation Note:** Technical observations, observed bugs, prompt failures, and architectural reversals below are documented directly from repository build history (`BUILD_LOG.md`, `PROMPTS.md`, commits `0390423`–`f85f1e7`). Personal reflections and self-ratings in Question 5 remain explicitly marked for developer confirmation prior to final Google Form submission.

---

## 1. The Hardest Bug You Hit, and How You Found It

During Day 4 verification, unit tests for `renderReportOgElement` passed structural JSX serialization checks, yet calling `new ImageResponse(renderReportOgElement(report), { width: 1200, height: 630 })` against a real `SanitizedPublicReport` payload failed at runtime inside `@vercel/og` (Satori). Satori enforces strict layout rules—every `<div>` with multiple React child expressions requires an explicit `display: flex`, and mixed text/number interpolation children inside `<span>` nodes trigger a layout crash even though TypeScript and React DOM render them fine.

I caught it only when writing a real PNG generation script (`render-og-email.ts`) rather than trusting mocked JSX string checks. My initial suspicion was font-loading inside Satori, so I tested a stripped minimal element first—which passed immediately. Isolating JSX nodes section-by-section proved the issue was multi-expression children inside flex containers. Normalizing all interpolated labels into single JavaScript template literals (e.g., `` `Save ${monthlySaved}/mo` ``) and adding an automated test inspecting actual PNG magic bytes (`0x89 0x50`) and header dimensions (`1200x630`) eliminated the failure permanently.

---

## 2. A Decision You Reversed During the Week

On Day 1, I assumed open-weight inference via Groq alone could populate all three required model tiers (flagship, mid-tier, smallest) cleanly in `PRICING_SOURCES.md` and `MODEL_TIERS.md`, and planned to rank every listed model uniformly by price. Direct documentation verification reversed both assumptions.

First, Groq's public self-serve catalog had moved Meta Llama models to Enterprise Contact Sales, leaving only two GA text models (`gpt-oss-120b` and `gpt-oss-20b`), while DeepSeek listed two active text models with no Batch API. Rather than inventing a third tier, I added **Together AI** (`Kimi-K3.1-Pro`, `Muse-Glimmer-30B`, `GLM-5.3-Flash`) for complete open-weight coverage and documented DeepSeek's gap transparently. Second, inspecting Artificial Analysis v5 scores showed several newer budget models (`gemini-3.8-flash`, `ministral-3-3b-25-12`, `gpt-oss-20b`) lacked public scores (`--`). During Day 3 hardening, I reversed ranking unscored `[D]` models alongside `[B]` benchmarked options and restricted automated primary downgrades and routing exclusively to benchmark-evidenced models.

---

## 3. How Your Intake Prompt Evolved

Early iterations of the Day 3 Groq intake flow (`openai/gpt-oss-20b`) enabled `response_format: { type: "json_schema", strict: true }` with nullable integer fields. On realistic plain-English prompts like *"We run a support bot on GPT-4-class models, 40k chats/month, long system prompt"*, two failures surfaced during live testing:

1. Default reasoning effort consumed ~`1,271` completion tokens silently inside internal thinking before hitting `max_completion_tokens`, truncating JSON mid-object.
2. Nullable integer union schemas (`["integer", "null"]`) triggered intermittent HTTP `400` schema validation rejections or fabricated token guesses instead of surfacing missing fields for user review.

**Fix (`src/lib/ai/intake-service.ts`, `intake-schema.ts`, `PROMPTS.md`):** Lowered `reasoning_effort: "low"` (keeping full round-trip latency at `~745–985ms`), switched Groq wire formatting to `strict: false`, tightened the system prompt to explicitly prohibit pricing guesses and require missing quantities to be flagged rather than invented, and normalized any `"missing"` / empty tokens in `RawAiIntakeResponseSchema` into typed `null` values paired with `"missing"` provenance badges in the UI before calculation.

---

## 4. How You Used AI Coding Tools

I used AI engineering assistants iteratively across architecture scaffolding, Tailwind component composition, Vitest unit-test generation, and edge-case code reviews. Every external factual claim—model identifiers, token prices, context-window thresholds, Batch/caching stacking rules, PostgreSQL RLS policies, and Satori OG constraints—was treated as untrusted until independently verified against primary docs or executed tests.

One clear failure mode I caught during Day 1 audit: an early draft pricing list hallucinated deprecated or non-existent model identifiers (`codestral-2508` vs `mistral-large-4-0`) and implicitly assumed Groq allowed stacking prompt caching with 50% Batch discounts. Auditing live provider docs proved Mistral had deprecated `mistral-large-2512` and Groq explicitly disables caching+batch stacking. Catching that prevented wrong baseline savings calculations across the entire engine and shaped our `includedInEngine` + `stacksWithBatch` catalog constraints. *(Personal review & confirmation pending developer before submission.)*

---

## 5. Self-Ratings (1–10) & One-Sentence Reasoning

> **Developer Confirmation Required:** Please fill in and confirm your genuine 1–10 ratings and personal one-sentence rationale for each rubric dimension below before submitting:

- **Discipline:** `[Pending developer rating /10]` — _[Developer confirmation pending — e.g., commits across 5 distinct days and honest missed-day logging on Dec 19.]_
- **Code quality:** `[Pending developer rating /10]` — _[Developer confirmation pending — strict TypeScript, Zod boundaries, server-only DB/email separation, 63+ Vitest checks.]_
- **Design sense:** `[Pending developer rating /10]` — _[Developer confirmation pending — Stripe/Linear-inspired tabular financial typography and responsive mobile tables.]_
- **Problem-solving:** `[Pending developer rating /10]` — _[Developer confirmation pending — resolving Satori OG layout bugs, Groq reasoning-budget truncation, and concurrent Redis locks.]_
- **Product thinking:** `[Pending developer rating /10]` — _[Developer confirmation pending — separating standard levers from optional Meterline capacity, threshold-specific CTAs, and zero pre-result email walls.]_
