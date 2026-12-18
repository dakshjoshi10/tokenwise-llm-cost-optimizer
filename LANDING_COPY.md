# TokenWise — Landing Page Copy

**Product:** TokenWise (By Meterline)  
**Last Updated:** 2026-12-18 (Day 1)  
**Consistency Note:** Every headline, CTA, trust statement, and FAQ entry below matches the copy rendered on the Day 1 landing page (`src/app/page.tsx` and `src/components/landing/`).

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

- **Sample Workload Shown:**
  - Support chat assistant (`gpt-6.3-astra`, 40,000 req/mo, 2,200 avg input / 450 avg output tokens, 65% repeated system prompt)
  - Nightly ticket tagging (`claude-sonnet-5-5`, 200,000 req/mo, 600 avg input / 40 avg output tokens, 100% batch-eligible)
- **Illustrative Output Cards:**
  - Sample baseline spend vs. optimized spend preview, showing lever attribution across Model Downgrade, Prompt Caching, Batch Processing, Intelligent Routing, and Meterline Committed Capacity (20%).

*(Note: TokenWise intentionally excludes fake customer logos, invented user counts, and fabricated testimonials.)*

---

## 3. Supported Provider Categories

Displayed with an explicit note that TokenWise is an independent analysis tool with no official partnership or endorsement from any listed provider:

1. OpenAI
2. Anthropic
3. Google Gemini
4. Mistral
5. DeepSeek
6. Hosted open-weight models (provisionally Groq)

---

## 4. How It Works (3 Steps)

1. **Describe your AI workload** — Enter your models, monthly request volumes, token lengths, and quality tolerance manually—or describe them in plain English when intake launches.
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
   No login is required to calculate your savings. Today's Day 1 foundation runs locally with no data persistence. Once the full calculator and report-saving flow ship, workload inputs will only be saved to a database if you explicitly choose to save or share a report—and public share links will always strip your email and company name.

2. **How accurate is this?**  
   Every price in TokenWise traces directly to published provider rate cards with a recorded verification date, and cost math is strictly deterministic—never guessed by an LLM. That said, real-world bills depend on actual token distributions, cache hit rates, and reasoning-token variance, so treat every figure as a planning estimate rather than a guarantee.

3. **Do I need to provide my API keys?**  
   Never. TokenWise analyzes your workload from the model names, volumes, and token estimates you provide. You never enter OpenAI, Anthropic, Google, Mistral, DeepSeek, or Groq API keys.

4. **Will switching models affect output quality?**  
   Potentially, which is why TokenWise pairs every downgrade recommendation with task-specific quality tiers backed by public benchmarks and provider docs. Because benchmarks never capture every edge case in your prompts, you should always run your own evaluation suite on real traffic before switching models in production.

5. **Is TokenWise free to use?**  
   Yes. TokenWise is completely free to use with no signup required. It is built by Meterline (a fictional committed-capacity and routing platform for this product build) to help teams spot wasted LLM spend—and to offer a conversation only when high-savings teams want help capturing deeper discounts.
