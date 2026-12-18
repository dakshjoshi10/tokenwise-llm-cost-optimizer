# TokenWise — Official LLM Pricing Sources

**Verification Date:** 2026-12-18  
**Unit:** USD per 1,000,000 tokens (1M tokens), unless stated otherwise.  
**Policy:** Every price in TokenWise's pricing catalog traces directly to official provider documentation. Ambiguities, unsupported features, conditional pricing bands, and unverified attributes are flagged explicitly and excluded from deterministic engine calculations until resolved.

---

## OpenAI

- `gpt-6.3-astra` (Flagship): input $8.00 / output $40.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-18
- Prompt caching (`gpt-6.3-astra`): write $8.00 (standard input; automatic) / read $0.40 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-18
- `gpt-6.2-sol` (Mid-tier): input $2.00 / output $10.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-18
- Prompt caching (`gpt-6.2-sol`): write $2.00 (standard input; automatic) / read $0.10 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-18
- `gpt-6.1-terra` (Mid-tier / Value): input $1.00 / output $5.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-18
- Prompt caching (`gpt-6.1-terra`): write $1.00 (standard input; automatic) / read $0.05 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-18
- `gpt-6-luna` (Smallest): input $0.10 / output $0.50 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-18
- Prompt caching (`gpt-6-luna`): write $0.10 (standard input; automatic) / read $0.01 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-18
- **Batch / Flex API:** 50% discount off standard input and output rates (24-hour window; e.g., `gpt-6.1-terra` $0.50 / $2.50, `gpt-6-luna` $0.05 / $0.25 per 1M tokens). Background request tiers on GPT-6 also publish 30% off (2-hour window) and 40% off (8-hour window) — https://openai.com/api/pricing/ — checked 2026-12-18
- **Conditions & Limitations:**
  - Short-context rates above apply up to 272,000 input tokens (including cached tokens). Prompts exceeding 272,000 input tokens incur long-context pricing across the request (`gpt-6.3-astra`: $16.00 in / $60.00 out / $0.80 cached; `gpt-6.2-sol`: $4.00 in / $15.00 out / $0.20 cached; `gpt-6-luna`: $0.20 in / $0.75 out / $0.02 cached).
  - Prompt caching is automatic and activates only for identical prefixes of **>= 1,024 tokens** (scaling in 128-token increments).
  - Fast speed tier doubles (2x) standard token pricing.

---

## Anthropic

- `claude-fable-5-2` (Specialist Flagship): input $8.00 / output $40.00 per 1M tokens — https://claude.com/pricing — checked 2026-12-18
- Prompt caching (`claude-fable-5-2`): write $10.00 (5m TTL, 1.25x) or $16.00 (1h TTL, 2.0x) / read $0.20 (0.025x) per 1M tokens — https://claude.com/pricing — checked 2026-12-18
- `claude-opus-5-5` (Flagship): input $4.00 / output $20.00 per 1M tokens — https://claude.com/pricing — checked 2026-12-18
- Prompt caching (`claude-opus-5-5`): write $5.00 (5m TTL, 1.25x) or $8.00 (1h TTL, 2.0x) / read $0.20 (0.05x) per 1M tokens — https://claude.com/pricing — checked 2026-12-18
- `claude-sonnet-5-5` (Mid-tier): input $2.00 / output $10.00 per 1M tokens — https://claude.com/pricing — checked 2026-12-18
- Prompt caching (`claude-sonnet-5-5`): write $2.50 (5m TTL, 1.25x) or $4.00 (1h TTL, 2.0x) / read $0.10 (0.05x) per 1M tokens — https://claude.com/pricing — checked 2026-12-18
- `claude-haiku-5-5` (Smallest, <= 100k tokens): input $0.10 / output $0.50 per 1M tokens — https://claude.com/pricing — checked 2026-12-18
- Prompt caching (`claude-haiku-5-5`, <= 100k tokens): write $0.125 (5m TTL, 1.25x) or $0.20 (1h TTL, 2.0x) / read $0.01 (0.1x) per 1M tokens — https://claude.com/pricing — checked 2026-12-18
- **Batch API (Message Batches):** Flat 50% discount off standard input and output rates (`claude-opus-5-5` $2.00 / $10.00; `claude-sonnet-5-5` $1.00 / $5.00; `claude-haiku-5-5` <= 100k $0.05 / $0.25). Prompt caching multipliers stack with Batch API discounts (best-effort async hit rate) — https://claude.com/pricing — checked 2026-12-18
- **Conditions & Limitations:**
  - `claude-haiku-5-5` switches to a higher pricing band above 100k tokens: $0.50 input / $2.50 output / $0.05 cache read / $0.625 5m cache write per 1M tokens.
  - US-only inference residency adds a 1.1x multiplier; Fast mode on select models doubles (2x) standard pricing.
  - **Unverified / Conditional attribute:** Anthropic enforces model-specific minimum token thresholds for prompt caching (historically 512, 1,024, 2,048, or 4,096 tokens depending on model generation). Exact per-model cache floors for `5.5` series models could not be independently confirmed from the top-level pricing summary and are marked conditional (`>= 1,024`–`4,096` tokens) pending direct verification in Anthropic's prompt caching reference before Day 2 engine finalization.

---

## Google (Gemini)

- `gemini-4-carbon` (Flagship): input $4.00 / output (incl. thinking) $20.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- Context caching (`gemini-4-carbon`, implicit): write $4.00 (standard input; $0 storage fee; 1.25x surcharge scheduled starting 2027-01-12) / read $0.20 (0.05x) per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- `gemini-4-neon` (Upper Mid-tier): input $3.00 / output (incl. thinking) $15.00 per 1M tokens (global endpoint) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- Context caching (`gemini-4-neon`, implicit): write $3.00 / read $0.15 (0.05x) per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- `gemini-4-hydrogen` (Mid-tier): input $1.50 / output (incl. thinking) $7.50 per 1M tokens (global endpoint) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- Context caching (`gemini-4-hydrogen`, implicit): write $1.50 / read $0.075 (0.05x) per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- `gemini-3.8-flash` (Value Mid-tier, introductory through 2026-12-31): input $0.75 / output (incl. thinking) $3.75 per 1M tokens (transitions to $1.50 / $7.50 on 2027-01-01) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- Context caching (`gemini-3.8-flash`): write $0.75 / read $0.075 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- `gemini-3.5-flash-lite` (Smallest): input $0.30 / output (incl. thinking) $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- Context caching (`gemini-3.5-flash-lite`): write $0.30 / read $0.03 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- **Batch API:** Flat 50% discount on Paid Tier standard input and output rates (`gemini-4-carbon` $2.00 / $10.00; `gemini-4-hydrogen` $0.75 / $3.75; `gemini-3.5-flash-lite` $0.15 / $1.25 per 1M tokens). Context caching is supported within batch jobs — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- **Conditions & Limitations:**
  - Minimum token floor for implicit context caching: **>= 4,096 tokens** for Gemini 4 and Pro models; **>= 1,024 tokens** for Flash models. Implicit caching carries **$0 hourly storage fee**; explicit `caches.create` storage fees apply if explicit TTL reservation is used.
  - Non-global regional endpoints on `gemini-4-neon` ($3.30 / $16.50) and `gemini-4-hydrogen` ($1.65 / $8.25) carry a 1.1x regional premium.
  - Thinking tokens generated during reasoning are billed at the output token rate.
  - Free tier exists for `gemini-4-hydrogen` and `gemini-3.5-flash-lite` with strict rate limits, unsuitable for unconstrained production SaaS traffic.

---

## Mistral

- `Mistral Large 4` (Public Preview — excluded from GA default recommendations until GA): input $1.36 / output $4.18 per 1M tokens — https://mistral.ai/pricing/ — checked 2026-12-18
- Prompt caching (`Mistral Large 4`): write $1.36 / read $0.14 per 1M tokens — https://mistral.ai/pricing/ — checked 2026-12-18
- `mistral-large-latest` (`Mistral Large 3`, Flagship GA): input $0.50 / output $1.50 per 1M tokens — https://docs.mistral.ai/getting-started/models/models_overview/ — checked 2026-12-18
- Prompt caching (`mistral-large-latest`): write $0.50 / read $0.05 (10% of input) per 1M tokens — https://docs.mistral.ai/getting-started/models/models_overview/ — checked 2026-12-18
- `mistral-medium-latest` (`Mistral Medium 3.5`, Upper Mid-tier): input $1.50 / output $7.50 per 1M tokens — https://docs.mistral.ai/getting-started/models/models_overview/ — checked 2026-12-18
- Prompt caching (`mistral-medium-latest`): write $1.50 / read $0.15 (10% of input) per 1M tokens — https://docs.mistral.ai/getting-started/models/models_overview/ — checked 2026-12-18
- `codestral-2508` (`Codestral`, Code Specialist): input $0.30 / output $0.90 per 1M tokens — https://docs.mistral.ai/getting-started/models/models_overview/ — checked 2026-12-18
- Prompt caching (`codestral-2508`): write $0.30 / read $0.03 (10% of input) per 1M tokens — https://docs.mistral.ai/getting-started/models/models_overview/ — checked 2026-12-18
- `mistral-small-latest` (`Mistral Small 4`, Mid-tier): input $0.15 / output $0.60 per 1M tokens — https://docs.mistral.ai/getting-started/models/models_overview/ — checked 2026-12-18
- Prompt caching (`mistral-small-latest`): write $0.15 / read $0.015 (10% of input) per 1M tokens — https://docs.mistral.ai/getting-started/models/models_overview/ — checked 2026-12-18
- `ministral-3b-2512` (`Ministral 3 3B`, Smallest): input $0.10 / output $0.10 per 1M tokens — https://docs.mistral.ai/getting-started/models/models_overview/ — checked 2026-12-18
- Prompt caching (`ministral-3b-2512`): write $0.10 / read $0.01 (10% of input) per 1M tokens — https://docs.mistral.ai/getting-started/models/models_overview/ — checked 2026-12-18
- **Batch API:** Asynchronous batch jobs over a 24-hour window receive a 50% discount off standard rates — https://mistral.ai/pricing/ — checked 2026-12-18
- **Conditions & Ambiguities:**
  - Prompt caching operates in **64-token prefix blocks** (minimum 64 tokens; supports `prompt_cache_key`).
  - Note pricing inversion: `mistral-medium-latest` ($1.50 / $7.50) is currently more expensive than `mistral-large-latest` (`Mistral Large 3`, $0.50 / $1.50). Both are retained faithfully without altering provider rates.
  - `Mistral Large 4` is in Public Preview (`unverified` for GA SLA and batch discount eligibility); excluded from automated default recommendations until GA.

---

## DeepSeek

- `deepseek-v4-pro` (`DeepSeek-V4-Pro-0813`, Flagship): peak input (cache miss) $1.32 / output $3.96 per 1M tokens; off-peak input (cache miss) $0.66 / output $1.98 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-18
- Prompt caching (`deepseek-v4-pro`, automatic disk cache): write $0 (standard miss price) / read (cache hit) $0.044 peak or $0.022 off-peak per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-18
- `deepseek-flash` (`DeepSeek-V4.1-Flash-1214`, Mid-tier & Smallest): peak input (cache miss) $0.30 / output $1.20 per 1M tokens; off-peak input (cache miss) $0.15 / output $0.60 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-18
- Prompt caching (`deepseek-flash`, automatic disk cache): write $0 (standard miss price) / read (cache hit) $0.006 peak or $0.003 off-peak per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-18
- **Batch API:** **Unsupported.** DeepSeek does not offer a dedicated asynchronous 24-hour Batch API; deferrable workloads instead benefit from 50% off-peak rates outside `01:00–04:00` and `06:00–10:00` UTC Mon–Fri (excluding Chinese public holidays) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-18
- **Documented Ambiguity & Resolution (3-Model Tier Requirement):**
  - DeepSeek's official rate card currently lists only **two** active text models (`deepseek-v4-pro` and `deepseek-flash`) rather than three separate tiers.
  - **Resolution:** TokenWise maps `deepseek-v4-pro` as DeepSeek's Flagship tier and `deepseek-flash` as both its Mid-tier and Smallest/Budget tier rather than inventing a non-existent third model. Default deterministic cost baseline uses **Peak** rates unless the workload explicitly marks deferrable traffic eligible for Off-Peak scheduling.

---

## Hosted Open-Weight Models (Provisionally Groq)

- `openai/gpt-oss-120b` (Hosted Open-Weight Flagship on Groq): input $0.33 / output $0.71 per 1M tokens — https://groq.com/pricing — checked 2026-12-18
- Prompt caching (`openai/gpt-oss-120b`): write $0.33 (automatic) / read $0.17 (50% off) per 1M tokens — https://groq.com/pricing — checked 2026-12-18
- `openai/gpt-oss-20b` (Hosted Open-Weight Smallest on Groq): input $0.17 / output $0.36 per 1M tokens — https://groq.com/pricing — checked 2026-12-18
- Prompt caching (`openai/gpt-oss-20b`): write $0.17 (automatic) / read $0.09 (50% off) per 1M tokens — https://groq.com/pricing — checked 2026-12-18
- `qwen/qwen3.8-27b` (Preview on Groq — **Unverified / Excluded from GA engine**): reported $0.80 input / $4.00 output per 1M tokens; prompt caching unsupported — https://console.groq.com/docs/models — checked 2026-12-18
- `llama-3.3-70b-versatile` & `llama-3.1-8b-instant` (Meta Llama on Groq): **Enterprise / Contact Sales** (no public self-serve per-1M token list price) — https://console.groq.com/docs/models — checked 2026-12-18
- **Batch API (Groq):** Flat 50% discount on supported production models (24-hour to 7-day window). **Non-stacking rule:** Prompt caching and Batch API discounts do **not** stack on Groq — https://groq.com/pricing — checked 2026-12-18
- **Documented Ambiguities & Resolution:**
  1. **Meta Llama on Groq:** Meta Llama 3.1/3.3 models on Groq moved to Enterprise / Contact Sales pricing with no public list price. We exclude them from self-serve deterministic math rather than fabricating prices.
  2. **Groq 3-Model Coverage & Rate Variance:** Publicly priced self-serve text models on `groq.com/pricing` currently center on two GA GPT-OSS tiers (`openai/gpt-oss-120b` at $0.33/$0.71 and `openai/gpt-oss-20b` at $0.17/$0.36), plus `qwen/qwen3.8-27b` in Preview (and third-party aggregators also show legacy/promotional $0.15/$0.60 and $0.075/$0.30 figures for GPT-OSS). TokenWise uses Groq's official `groq.com/pricing` GA rates ($0.33/$0.71 and $0.17/$0.36) and excludes `qwen/qwen3.8-27b` until it reaches GA with verified `groq.com/pricing` rates.
  3. **Together AI Reference (Non-Engine Fallback Note):** Together AI (`https://www.together.ai/pricing`, checked 2026-12-18) publishes serverless Meta Llama pricing (e.g., Llama 3.3 70B at $1.04/$1.04, Llama 3.1 8B at $0.18–$0.20, Llama 3.2 3B at $0.06), which can be evaluated on Day 2 if we add Together AI as a second open-weight host.
