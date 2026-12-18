# TokenWise — Official LLM Pricing Sources

**Verification Date:** 2026-12-18  
**Method:** Directly fetched and inspected live official provider pricing pages, model catalogs, prompt-caching docs, and batch-API docs on 2026-12-18.  
**Unit:** USD per 1,000,000 tokens (1M tokens), unless stated otherwise.  
**Policy:** Every active entry in `src/lib/pricing/catalog.ts` matches the exact rates, API identifiers, caching thresholds, and batch rules verified below. Deprecated, preview, and enterprise-custom entries are explicitly marked and excluded (`includedInEngine: false`).

---

## OpenAI

- `gpt-6.3-astra` (Flagship): input $8.00 / output $40.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- Prompt caching (`gpt-6.3-astra`): read $0.40 per 1M tokens; Responses API write $10.00 (30m, 1.25x) or $20.00 (12h, 2.5x); Chat Completions $0 write surcharge — https://developers.openai.com/api/docs/guides/prompt-caching.md — checked 2026-12-18
- `gpt-6.2-sol` (Mid-tier): input $2.00 / output $10.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- Prompt caching (`gpt-6.2-sol`): read $0.10 per 1M tokens; Responses API write $2.50 (30m) or $5.00 (12h) — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- `gpt-6.1-terra` (Mid-tier / Value): input $1.00 / output $5.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- Prompt caching (`gpt-6.1-terra`): read $0.05 per 1M tokens; Responses API write $1.25 (30m) or $2.50 (12h) — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- `gpt-6-luna` (Smallest): input $0.10 / output $0.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- Prompt caching (`gpt-6-luna`): read $0.01 per 1M tokens; Responses API write $0.125 (30m) or $0.25 (12h) — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- **Batch / Flex API:** 50% discount off standard rates (`gpt-6.3-astra` $4.00 / $20.00, cached $0.20; `gpt-6.2-sol` $1.00 / $5.00, cached $0.05; `gpt-6.1-terra` $0.50 / $2.50, cached $0.025; `gpt-6-luna` $0.05 / $0.25, cached $0.005). Note: `gpt-6.3-astra` and `gpt-6.2-sol` support Batch API only (not Flex). Background requests also list 30% off (2h) and 40% off (8h) — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- **Conditions:** Short rates above apply <=272,000 input tokens (incl. cached); >272k doubles input/cached and scales output by 1.5x (`gpt-6.3-astra` $16/$60/$0.80). Minimum cacheable prefix: **1,024 visible input tokens**. Batch table explicitly includes 50%-discounted cached input rates.

---

## Anthropic

- `claude-fable-5-2` (Flagship): input $8.00 / output $40.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Prompt caching (`claude-fable-5-2`): write $10.00 (5m TTL, 1.25x) or $16.00 (1h TTL, 2.0x) / read $0.20 (0.025x) per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- `claude-opus-5-5` (Flagship): input $4.00 / output $20.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Prompt caching (`claude-opus-5-5`): write $5.00 (5m TTL, 1.25x) or $8.00 (1h TTL, 2.0x) / read $0.20 (0.05x) per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- `claude-sonnet-5-5` (Mid-tier): input $2.00 / output $10.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Prompt caching (`claude-sonnet-5-5`): write $2.50 (5m TTL, 1.25x) or $4.00 (1h TTL, 2.0x) / read $0.10 (0.05x) per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- `claude-haiku-5-5` (Smallest, <=100k tokens): input $0.10 / output $0.50 per 1M tokens (>100k: $0.50 / $2.50) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Prompt caching (`claude-haiku-5-5`, <=100k tokens): write $0.125 (5m, 1.25x) or $0.20 (1h, 2.0x) / read $0.01 (0.1x) per 1M tokens (>100k: write $0.625 / $1.00, read $0.05) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- **Minimum Cacheable Prompt Length:** Verified at **512 tokens** across `claude-fable-5-2`, `claude-opus-5-5`, `claude-sonnet-5-5`, and `claude-haiku-5-5` — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-18
- **Batch API:** 50% discount on both input and output tokens (`claude-fable-5-2` $4/$20; `claude-opus-5-5` $2/$10; `claude-sonnet-5-5` $1/$5; `claude-haiku-5-5` <=100k $0.05/$0.25). Prompt caching multipliers stack with Batch API discounts — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- **API Identifiers Verified:** Exact Claude API IDs (`claude-fable-5-2`, `claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5`) confirmed on https://platform.claude.com/docs/en/models/overview — checked 2026-12-18

---

## Google (Gemini)

- `gemini-4-carbon` (Flagship): input $4.00 / output (incl. thinking) $20.00 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-18
- Context caching (`gemini-4-carbon`): implicit only, min 4,096 tokens, $0 storage, read $0.20 (95% off) — https://aistudio.google.com/docs/caching — checked 2026-12-18
- `gemini-4-neon` (Flagship): input $3.00 / output (incl. thinking) $15.00 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-18
- Context caching (`gemini-4-neon`): implicit only, min 4,096 tokens, $0 storage, read $0.15 (95% off) — https://aistudio.google.com/docs/caching — checked 2026-12-18
- `gemini-4-hydrogen` (Mid-tier): input $1.50 / output (incl. thinking) $7.50 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-18
- Context caching (`gemini-4-hydrogen`): implicit only, min 4,096 tokens, $0 storage, read $0.075 (95% off) — https://aistudio.google.com/docs/caching — checked 2026-12-18
- `gemini-3.8-flash` (Mid-tier, introductory through 2026-12-31): input $0.75 / output $3.75 per 1M tokens (transitions to $1.50 / $7.50 on 2027-01-01) — https://aistudio.google.com/docs/pricing — checked 2026-12-18
- Context caching (`gemini-3.8-flash`): min 4,096 tokens, read $0.075 (90% off through 2026-12-31; $0.15 from 2027-01-01), explicit storage $0.50/1M tokens/hr through 2026-12-31 ($1.00 from 2027-01-01) — https://aistudio.google.com/docs/pricing & https://aistudio.google.com/docs/caching — checked 2026-12-18
- `gemini-3.5-flash-lite` (Smallest): input $0.30 / output $2.50 per 1M tokens; cached read $0.03 + explicit storage $1.00/1M tokens/hr (exact implicit min token floor not listed in v4 implicit table) — https://aistudio.google.com/docs/pricing — checked 2026-12-18
- **Batch API:** 50% of standard interactive cost (24h SLO); context caching is supported for batch requests — https://aistudio.google.com/docs/batch-api — checked 2026-12-18
- **Upcoming Change:** Starting 2027-01-12, Gemini 4 cache writes incur a 1.25x surcharge (Batch API remains exempt).

---

## Mistral

- `mistral-large-4-0` (`Mistral Large 4`, alias `mistral-large`, Flagship GA): input $0.70 / output $2.10 / cached input $0.07 per 1M tokens — https://docs.mistral.ai/models/mistral-large-4 & https://docs.mistral.ai/inference/pricing — checked 2026-12-18
- `mistral-small-4-0-26-03` (`Mistral Small 4`, aliases `mistral-small-2603`, `mistral-small-latest`, Mid-tier GA): input $0.15 / output $0.60 per 1M tokens; cached input not offered (`-`) — https://docs.mistral.ai/models/mistral-small-4-0-26-03 & https://docs.mistral.ai/inference/pricing — checked 2026-12-18
- `ministral-3-3b-25-12` (`Ministral 3 (3B)`, aliases `ministral-3b-2512`, `ministral-3b-latest`, Smallest GA): input $0.10 / output $0.10 per 1M tokens; cached input not offered (`-`) — https://docs.mistral.ai/models/ministral-3-3b-25-12 & https://docs.mistral.ai/inference/pricing — checked 2026-12-18
- **Prompt Caching:** 64-token prefix blocks (`prompt_cache_key`); billed at 10% of input where supported (supported on `Mistral Large 4`, excluded `-` on `Mistral Small 4` and `Ministral 3` in live pricing table) — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-18
- **Batch Processing:** 50% discount on asynchronous batch workloads (`mistral-large-4-0` $0.35/$1.05; `mistral-small-4-0-26-03` $0.075/$0.30; `ministral-3-3b-25-12` $0.05/$0.05) — https://docs.mistral.ai/inference/batch-processing — checked 2026-12-18
- **Deprecated / Preview Models Excluded from Engine:**
  - `mistral-5-flash` ($0.21/$0.60, cached $0.025) & `mistral-5-nano` ($0.105/$0.30, cached $0.0125): marked **Public Preview** on model cards — excluded until GA.
  - `codestral-2508` (deprecated 2026-11-30, retiring 2026-12-31) & `mistral-large-2512` / `Mistral Large 3` (deprecated 2026-10-31, retiring 2027-04-30) — replaced by `Mistral Large 4` (`mistral-large-4-0`).

---

## DeepSeek

- `deepseek-v4-pro` (`DeepSeek-V4-Pro-0813`, Flagship): peak input (cache miss) $1.32 / cache hit $0.044 / output $3.96 per 1M tokens; off-peak input $0.66 / cache hit $0.022 / output $1.98 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-18
- `deepseek-flash` (`DeepSeek-V4.1-Flash-1214`, Mid-tier & Smallest): peak input (cache miss) $0.30 / cache hit $0.006 / output $1.20 per 1M tokens; off-peak input $0.15 / cache hit $0.003 / output $0.60 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-18
- **Batch API:** **Unsupported.** Off-peak pricing (50% lower) applies outside 01:00–04:00 & 06:00–10:00 UTC Mon–Fri (excl. Chinese public holidays).
- **Documented 3-Model Ambiguity & Resolution:** DeepSeek publishes only **two** active text models (`deepseek-v4-pro` and `deepseek-flash`). TokenWise maps `deepseek-v4-pro` as Flagship and `deepseek-flash` across Mid/Smallest roles rather than inventing a third model.

---

## Hosted Open-Weight Providers (Groq + Together AI)

### 1. Groq (https://console.groq.com/docs/models)
- `openai/gpt-oss-120b` (GA Flagship on Groq): input $0.33 / output $0.71 / cached input $0.165 (50% off) per 1M tokens — https://console.groq.com/docs/models & https://console.groq.com/docs/prompt-caching — checked 2026-12-18
- `openai/gpt-oss-20b` (GA Smallest on Groq): input $0.17 / output $0.36 / cached input $0.085 (50% off) per 1M tokens — https://console.groq.com/docs/models & https://console.groq.com/docs/prompt-caching — checked 2026-12-18
- **Groq Caching & Batch Rules:** Caching min prefix varies 128–1,024 tokens (volatile memory, 2h TTL). Batch API (24h–7d) provides a 50% discount (`$0.165/$0.355` and `$0.085/$0.18`). **Non-stacking:** Prompt caching does **not** stack with Batch API on Groq (`https://console.groq.com/docs/batch`).
- **Excluded on Groq:** `llama-3.1-8b-instant` and `llama-3.3-70b-versatile` (Enterprise / Contact Sales); `qwen/qwen3.8-27b` ($0.80/$4.00, Preview).

### 2. Together AI (https://docs.together.ai/docs/serverless/models) — Added for Full 3-Tier Open-Weight Coverage
Because Groq currently offers only 2 GA self-serve text models with public prices, Together AI provides verified 3-tier serverless open-weight coverage:
- `moonshotai/Kimi-K3.1-Pro` (Flagship Open-Weight): input $2.00 / output $10.00 / cached input $0.20 per 1M tokens — https://docs.together.ai/docs/serverless/models — checked 2026-12-18
- `meta-models/Muse-Glimmer-30B` (Mid-tier Open-Weight): input $0.35 / output $1.50 / cached input $0.04 per 1M tokens — https://docs.together.ai/docs/serverless/models — checked 2026-12-18
- `zai-org/GLM-5.3-Flash` (Smallest Open-Weight): input $0.15 / output $0.50 / cached input $0.03 per 1M tokens — https://docs.together.ai/docs/serverless/models — checked 2026-12-18
- **Together Caching & Batch Rules:** Automatic KV prefix caching (~1h best-effort TTL, $0 write fee) — https://docs.together.ai/docs/inference/chat/prompt-caching. Together Batch API runs at **standard rates (0% discount)** for chat/text models; the 50% Batch discount applies only to `openai/whisper-large-v3` and `nvidia/parakeet-tdt-0.6b-v3` — https://docs.together.ai/docs/inference/batch/overview — checked 2026-12-18.
