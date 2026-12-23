# TokenWise — Landing Page Copy

**Product:** TokenWise (By Meterline)  
**Last Updated:** 2026-12-23 (Synced with Production Landing Page)  
**Consistency Note:** Every headline, CTA, trust statement, and FAQ entry below matches the copy rendered on the production landing page (`src/app/page.tsx` and `src/components/landing/`).

---

## 1. Hero Section

- **Hero Headline (4 words — limit: <= 10 words):**  
  Smarter models. Lower costs.

- **Subheadline (21 words — limit: <= 25 words):**  
  Discover where your LLM budget goes and find cheaper models, caching strategies, and smarter routing without sacrificing the quality you need.

- **Primary CTA:**  
  Calculate my savings

- **Secondary CTA:**  
  See how it works

- **Trust Microcopy:**  
  Free to use. No signup required. Transparent calculations.

---

## 2. Illustrative Preview / Social Proof Block (Explicitly Labelled as Sample / Mocked)

> **Label displayed in UI:** *Illustrative sample report — synthetic workload figures for demonstration only, not verified customer savings.*

- **Sample Workload Shown (derived from verified 2026-12-18 OpenAI & Anthropic list rates):**
  - Support chat (`gpt-6.3-astra` -> `gpt-6.2-sol` + 50% prompt caching, 40,000 req/mo, 2,000 input / 400 output tokens): `$1,280 -> $244/mo`
  - Nightly ticket tagging (`claude-sonnet-5-5` -> `claude-haiku-5-5` + 100% batch, 200,000 req/mo, 600 input / 50 output tokens): `$340 -> $8.50/mo`
- **Illustrative Reconciled Totals Displayed:**
  - Current monthly spend: `$1,620/mo`
  - Optimized workload expenditure (before Meterline): `$252.50/mo`
  - Assumed optional Meterline committed-capacity discount (20%): `-$50.50/mo` (commercial scenario, not guaranteed savings)
  - Final spend (incl. Meterline): `$202/mo`
  - Total monthly savings: `$1,418/mo` (`-$1,283` model downgrade, `-$76` prompt caching, `-$50.50` assumed Meterline, `-$8.50` batch)
  - Potential annual savings: `$17,016/yr`

*(Note: TokenWise intentionally excludes fake customer logos, invented user counts, and fabricated testimonials.)*

---

## 3. Supported Provider Categories

Displayed with an explicit note that TokenWise is an independent analysis tool with no official partnership or endorsement from any listed provider:

1. OpenAI
2. Anthropic
3. Google Gemini
4. Mistral
5. DeepSeek
6. Hosted open-weight models (Groq and Together AI)

---

## 4. How It Works (3 Steps)

1. **Describe your AI workload** — Enter your models, monthly request volumes, token lengths, and quality tolerance manually—or describe them in plain English via live AI extraction for review before calculation.
2. **Compare costs and optimization opportunities** — Deterministic pricing rules evaluate model downgrades, prompt caching, batch processing, routing, and committed capacity without double-counting.
3. **Review and share your personalized savings report** — Inspect per-line recommendations, trade-offs, and lever breakdowns, then optionally save or share a PII-free report URL.

---

## 5. Five Optimization Mechanisms

1. **Model selection** — Replace frontier models with task-matched mid-tier or budget models where quality requirements allow.
2. **Prompt caching** — Apply provider-specific cache read/write rates and minimum token thresholds to repeated system prompts and shared context.
3. **Batch processing** — Route asynchronous, non-urgent workloads (such as nightly classification or summarization) through 24-hour batch tiers where supported.
4. **Intelligent routing** — Direct straightforward requests to a smaller, cheaper model while keeping complex edge cases on your primary model.
5. **Committed-use capacity** — Model the additional 20% discount available through Meterline's committed-use API capacity on top of structural optimizations.

---

## 6. Frequently Asked Questions (5 Questions)

1. **Is my data stored?**  
   No login is required to calculate savings. Manual workload inputs remain in your browser's local storage so drafts survive reloads, and plain-English intake sends only your description to the server extraction endpoint (protected by an atomic $5/day cap). Saving a shareable report URL or requesting an email breakdown stores a PII-stripped report snapshot when backend database storage is configured—never exposing emails, company names, or custom workload titles on public links.

2. **How accurate is this?**  
   Every price in TokenWise traces directly to published provider rate cards with a recorded verification date, and cost math is strictly deterministic—never guessed by an LLM. That said, real-world bills depend on actual token distributions, cache hit rates, and reasoning-token variance, so treat every figure as a planning estimate rather than a guarantee.

3. **Do I need to provide my API keys?**  
   Never. TokenWise analyzes your workload from the model names, volumes, and token estimates you provide. You never enter OpenAI, Anthropic, Google, Mistral, DeepSeek, or Groq API keys.

4. **Will switching models affect output quality?**  
   Potentially, which is why TokenWise pairs every downgrade recommendation with task-specific quality tiers backed by public benchmarks and provider docs. Because benchmarks never capture every edge case in your prompts, you should always run your own evaluation suite on real traffic before switching models in production.

5. **Is TokenWise free to use?**  
   Yes. TokenWise is completely free to use with no signup required. It is built by Meterline (a fictional committed-capacity and routing platform for this product build) to help teams spot wasted LLM spend—and to offer a conversation only when high-savings teams want help capturing deeper discounts.
