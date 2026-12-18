# TokenWise — Task-Specific Model Quality Tiers

**Last Updated:** 2026-12-18  
**Purpose:** Establish an evidence-based, defensible methodology for grouping current LLM models into task-specific quality tiers across the six required workload categories.  
**Core Principle:** Parameter count, list price, and vendor marketing claims are **not** evidence of quality. Every placement cites public benchmarks, independent leaderboards, or official capability documentation.

---

## 1. Quality Tier Definitions

In TokenWise's deterministic cost engine (Day 2), users specify one of three quality requirements per workload line:

| User Quality Requirement | Allowed Model Tiers | Intended Use Case |
| :--- | :--- | :--- |
| **Must stay frontier** | `Tier 1 (Frontier)` only | High-stakes reasoning, complex multi-file coding, autonomous multi-step agents where small accuracy drops are unacceptable |
| **Good enough is fine** | `Tier 1 (Frontier)` + `Tier 2 (Strong Production)` | Everyday customer chat, structured extraction, synthesis, and standard RAG where solid reliability matters more than peak benchmark rank |
| **Cheapest that works** | `Tier 1` + `Tier 2` + `Tier 3 (Budget / High-Throughput)` | High-volume classification, tagging, routing, boilerplate extraction, and simple summarization |

*Note: A model's tier is **task-specific**, not global. A model can sit in Tier 2 for classification while sitting in Tier 3 (or ineligible) for agentic coding.*

---

## 2. Public Evidence Sources Used

1. **Artificial Analysis Intelligence Index (v5.0)** — Composite score across knowledge work, coding, reasoning, and agentic benchmarks (`https://artificialanalysis.ai`, checked 2026-12-18).
   - Verified scores observed: `gpt-6.3-astra` (64), `gemini-4-carbon` (60), `claude-opus-5-5` (59), `gpt-6.2-sol` (57), `claude-sonnet-5-5` (55), `gemini-4-hydrogen` (54 Xhigh / 51 High), `deepseek-flash` / V4.1-Flash (41), `claude-haiku-5-5` (37), `gemini-3.8-flash` (31), `gpt-6-luna` (28), `Mistral Large 4` (26, Preview), `mistral-small-latest` (4 on reasoning slice), `openai/gpt-oss-120b` (4).
2. **LMArena / Chatbot Arena (`https://lmarena.ai` / `arena.ai`)** — Blind human-preference Elo ratings across general chat, Coding, and Hard Prompts subcategories (checked 2026-12-18).
3. **SWE-bench Verified / SWE-bench Pro / SWE-bench CLI** — Real-world GitHub repository bug resolution & terminal engineering benchmarks (`https://vals.ai`, `https://snorkel.ai`, `https://scale.com`, checked 2026-12-18).
   - Observed standings: `claude-opus-5-5` leads SWE-bench Verified (~97%) and SWE-bench CLI (16.6% Pass@1); `gpt-6` series (~96.2% Verified) and `deepseek-v4-pro` (~96.4% Verified) cluster near the top.
4. **Official Provider Model Cards & Role Documentation** — Task suitability and context/tool support (`openai.com`, `claude.com`, `ai.google.dev`, `docs.mistral.ai`, `api-docs.deepseek.com`, `console.groq.com`).

---

## 3. Task-Specific Quality Tiers (Provisional Day 1 Matrix)

### A. Chat (Support, Conversational Assistants)
- **Tier 1 (Frontier):** `gpt-6.3-astra`, `claude-opus-5-5`, `gemini-4-carbon`, `gemini-4-neon` (LMArena Hard Prompts & Intelligence Index >= 59; `gemini-4-neon` placed via Google deep-analysis positioning, exact AA score marked unverified).
- **Tier 2 (Strong Production):** `gpt-6.2-sol` (AA 57), `gpt-6.1-terra` (pending independent AA score; placed provisionally by OpenAI mid-tier positioning), `claude-sonnet-5-5` (AA 55), `gemini-4-hydrogen` (AA 54), `deepseek-v4-pro` (SWE/reasoning peer cluster), `mistral-large-latest` (`Mistral Large 3`, GA generalist flagship).
- **Tier 3 (Budget / High-Throughput):** `claude-haiku-5-5` (AA 37), `gemini-3.8-flash` (AA 31), `gpt-6-luna` (AA 28), `deepseek-flash` (AA 41 — strong value outlier), `gemini-3.5-flash-lite` (Google high-volume tier), `mistral-small-latest`, `openai/gpt-oss-120b`, `openai/gpt-oss-20b`.

### B. Classification and Extraction (Tagging, Triage, Structured JSON)
- **Tier 1 (Frontier):** `gpt-6.3-astra`, `claude-opus-5-5`, `gemini-4-carbon`.
- **Tier 2 (Strong Production):** `gpt-6.2-sol`, `claude-sonnet-5-5`, `gemini-4-hydrogen`, `deepseek-flash` (AA 41), `claude-haiku-5-5` (AA 37; explicitly documented by Anthropic for classification/extraction/routing).
- **Tier 3 (Budget / High-Throughput):** `gemini-3.8-flash`, `gpt-6-luna`, `gemini-3.5-flash-lite`, `mistral-small-latest`, `ministral-3b-2512`, `openai/gpt-oss-120b`, `openai/gpt-oss-20b`.
- *Engineering judgment:* Classification and schema extraction rarely benefit from frontier reasoning depth once clear examples are provided; mid/budget models like `claude-haiku-5-5`, `deepseek-flash`, and `gpt-6-luna` are eligible under "good enough" or "cheapest that works" if schema adherence is validated in tests.

### C. Summarization (Transcripts, Digests, Batch Briefs)
- **Tier 1 (Frontier):** `gpt-6.3-astra`, `claude-opus-5-5`, `gemini-4-carbon`.
- **Tier 2 (Strong Production):** `gpt-6.2-sol`, `claude-sonnet-5-5`, `gemini-4-hydrogen`, `deepseek-v4-pro`, `mistral-large-latest`.
- **Tier 3 (Budget / High-Throughput):** `deepseek-flash` (AA 41), `claude-haiku-5-5` (AA 37), `gemini-3.8-flash` (AA 31), `gpt-6-luna` (AA 28), `gemini-3.5-flash-lite`, `mistral-small-latest`, `openai/gpt-oss-120b`.

### D. Code Generation (IDE Assistants, Bug Fixes, Refactoring)
- **Tier 1 (Frontier):** `claude-opus-5-5` (SWE-bench Verified ~97%, CLI leader), `gpt-6.3-astra` (AA 64, LMArena Coding leader), `gemini-4-carbon` (AA 60, Google SWE flagship).
- **Tier 2 (Strong Production):** `gpt-6.2-sol` (AA 57), `claude-sonnet-5-5` (AA 55), `gemini-4-hydrogen` (AA 54), `deepseek-v4-pro` (SWE-bench Verified ~96.4%), `codestral-2508` (Mistral dedicated FIM/code model).
- **Tier 3 (Budget / High-Throughput):** `deepseek-flash` (AA 41), `claude-haiku-5-5` (AA 37), `gemini-3.8-flash` (AA 31), `gpt-6-luna` (AA 28 — suitable for boilerplate/autocomplete only, not multi-file reasoning).

### E. RAG and Question Answering (Grounded Retrieval)
- **Tier 1 (Frontier):** `gpt-6.3-astra`, `claude-opus-5-5`, `gemini-4-carbon` (1M context window).
- **Tier 2 (Strong Production):** `gpt-6.2-sol`, `claude-sonnet-5-5` (1M context), `gemini-4-hydrogen` (1M context), `deepseek-v4-pro` (1M context), `mistral-large-latest` (256k context).
- **Tier 3 (Budget / High-Throughput):** `deepseek-flash` (1M context, AA 41), `claude-haiku-5-5` (AA 37; watch >100k token pricing jump), `gemini-3.8-flash`, `gpt-6-luna`, `mistral-small-latest`.

### F. Agentic and Multi-Step Workloads (Tool Calling, Long-Horizon Plans)
- **Tier 1 (Frontier):** `claude-opus-5-5` (SWE-bench CLI leader, Anthropic long-running agent positioning), `gpt-6.3-astra` (AA 64), `gemini-4-carbon` (AA 60, autonomous multi-step agents).
- **Tier 2 (Strong Production):** `gpt-6.2-sol` (AA 57), `claude-sonnet-5-5` (AA 55), `gemini-4-hydrogen` (AA 54), `deepseek-v4-pro`.
- **Tier 3 (Restricted / Caution):** Budget models (`gpt-6-luna`, `ministral-3b-2512`, `openai/gpt-oss-20b`, `gemini-3.5-flash-lite`) are **not recommended** for multi-step agentic tool loops even under "cheapest that works" without human evals, because cascading tool-call errors multiply cost and latency.

---

## 4. Benchmark Limitations & Where Engineering Judgment Is Required

1. **Benchmark Saturation & Contamination:** Classic suites like SWE-bench Verified (>96% top scores) are near saturation, which is why harder evaluations (SWE-bench Pro, SWE-bench CLI, AA Intelligence Index v5) show much wider separation.
2. **Composite Indices Hide Task Failures:** A model with a mid-pack composite Intelligence Index (like `mistral-small-latest` scoring 4 on heavy reasoning slices or `openai/gpt-oss-120b` scoring 4 on high-effort reasoning) can still be fast and cost-effective for simple classification, while failing badly on agentic tool use.
3. **Unverified Placements Marked Explicitly:** Exact independent Intelligence Index v5 scores were not retrieved for `gpt-6.1-terra`, `gemini-4-neon`, `gemini-3.5-flash-lite`, `mistral-large-latest` (`Mistral Large 3`), `mistral-medium-latest`, `codestral-2508`, `ministral-3b-2512`, and `openai/gpt-oss-20b`. Those placements rely provisionally on official provider capability tiers and will be audited with specific benchmark citations before Day 2 engine lock-in.
4. **No Equivalence Guarantee:** Downgrading a model **never guarantees identical output quality**. Teams must run an evaluation harness on 50–200 representative production prompts (checking JSON validity, hallucination rate, tone, and refusal behavior) before switching production traffic.
