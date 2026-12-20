# TokenWise — Task-Specific Model Quality Tiers

**Last Updated:** 2026-12-18  
**Audit Standard:** Every placement below distinguishes **Direct Benchmark Evidence** (retrieved directly from live leaderboards) from **Official Capability Docs / Engineering Judgment**. Unscored models are flagged explicitly; no equivalence guarantee is implied.

---

## 1. Evidence Sources Audited Directly (2026-12-18)

1. **Artificial Analysis Intelligence Index v5** (`https://artificialanalysis.ai/leaderboards/models`, directly retrieved 2026-12-18):
   - `claude-fable-5-2` (Max): **65** (#1 of 142 ranked models)
   - `gpt-6.3-astra` (Max): **64**
   - `gemini-4-neon` (Xhigh): **62**
   - `gemini-4-carbon` (High): **60**
   - `claude-opus-5-5` (Max): **59**
   - `gpt-6.2-sol` (Max): **57**
   - `claude-sonnet-5-5` (Max): **55**
   - `gemini-4-hydrogen` (Xhigh): **54**
   - `gpt-6.1-terra` (Max): **51**
   - `moonshotai/Kimi-K3.1-Pro`: **47** (#1 open-weight model ranked)
   - `deepseek-flash` (`DeepSeek-V4.1-Flash-1214` Max): **41** (#2 open-weight model ranked)
   - `claude-haiku-5-5` (Max): **37**
   - `gpt-6-luna` (Max): **28**
   - `zai-org/GLM-5.3-Flash` (Max): **28**
   - `mistral-large-4-0` (`Mistral Large 4` High): **26**
   - `deepseek-v4-pro` (`DeepSeek-V4-Pro-0813` Max): **23** *(Note: older 0813 checkpoint scores **lower** than newer `DeepSeek-V4.1-Flash-1214`!)*
   - `gemini-3.5-flash-lite`: **12**
   - `meta-models/Muse-Glimmer-30B` (Glimmer High): **6**
   - `mistral-small-4-0-26-03` (Reasoning): **4**
   - `openai/gpt-oss-120b` (High): **4**
   - **Unscored (`--`) on AA Intelligence Index v5:** `openai/gpt-oss-20b`, `ministral-3-3b-25-12`, and `gemini-3.8-flash` (not listed in live v5 table snapshot).
2. **LMArena (`https://lmarena.ai/leaderboard`):** Direct automated fetch returned `HTTP 403 Forbidden`; therefore LMArena Elo figures are **not** cited as directly verified in this audit.
3. **Official Provider Model Cards & Role Documentation:** Verified directly from `developers.openai.com`, `platform.claude.com`, `aistudio.google.com`, `docs.mistral.ai`, `api-docs.deepseek.com`, `console.groq.com`, and `docs.together.ai`.

---

## 2. Quality Requirement Mapping

| User Quality Requirement | Allowed Model Tiers |
| :--- | :--- |
| **Must stay frontier** | `Tier 1 (Frontier)` only |
| **Good enough is fine** | `Tier 1 (Frontier)` + `Tier 2 (Strong Production)` |
| **Cheapest that works** | `Tier 1` + `Tier 2` + `Tier 3 (Budget / High-Throughput)` |

---

## 3. Task-Specific Quality Tiers (Audited Day 1 Matrix)

*Legend: **[B]** = Direct AA Intelligence Index v5 + Official Docs; **[D]** = Official Capability Docs / Engineering Judgment Only (AA score missing, `--`, or low reasoning-slice score).*

### A. Chat (Support, Conversational Assistants)
- **Tier 1 (Frontier):** `claude-fable-5-2` [B: 65], `gpt-6.3-astra` [B: 64], `gemini-4-neon` [B: 62], `gemini-4-carbon` [B: 60], `claude-opus-5-5` [B: 59].
- **Tier 2 (Strong Production):** `gpt-6.2-sol` [B: 57], `claude-sonnet-5-5` [B: 55], `gemini-4-hydrogen` [B: 54], `gpt-6.1-terra` [B: 51], `moonshotai/Kimi-K3.1-Pro` [B: 47], `deepseek-flash` [B: 41], `claude-haiku-5-5` [B: 37].
- **Tier 3 (Budget / High-Throughput):** `gpt-6-luna` [B: 28], `zai-org/GLM-5.3-Flash` [B: 28], `mistral-large-4-0` [B: 26], `deepseek-v4-pro` [B: 23], `gemini-3.5-flash-lite` [B: 12], `gemini-3.8-flash` [D], `mistral-small-4-0-26-03` [D], `ministral-3-3b-25-12` [D], `openai/gpt-oss-120b` [D], `openai/gpt-oss-20b` [D].

### B. Classification and Extraction (Tagging, Triage, Structured JSON)
- **Tier 1 (Frontier):** `claude-fable-5-2` [B: 65], `gpt-6.3-astra` [B: 64], `gemini-4-carbon` [B: 60], `claude-opus-5-5` [B: 59].
- **Tier 2 (Strong Production):** `gpt-6.2-sol` [B: 57], `claude-sonnet-5-5` [B: 55], `gemini-4-hydrogen` [B: 54], `gpt-6.1-terra` [B: 51], `deepseek-flash` [B: 41], `claude-haiku-5-5` [B: 37 — Anthropic explicitly positions Haiku 5.5 for classification, extraction, and routing].
- **Tier 3 (Budget / High-Throughput):** `gpt-6-luna` [B: 28], `zai-org/GLM-5.3-Flash` [B: 28], `gemini-3.5-flash-lite` [B: 12], `meta-models/Muse-Glimmer-30B` [D], `mistral-small-4-0-26-03` [D], `ministral-3-3b-25-12` [D], `openai/gpt-oss-120b` [D], `openai/gpt-oss-20b` [D].
- *Engineering judgment:* Classification/JSON extraction depends primarily on schema adherence rather than deep multi-step reasoning; budget models are eligible under "cheapest that works" when verified with strict JSON-schema evals.

### C. Summarization (Transcripts, Digests, Batch Briefs)
- **Tier 1 (Frontier):** `claude-fable-5-2` [B: 65], `gpt-6.3-astra` [B: 64], `gemini-4-neon` [B: 62], `gemini-4-carbon` [B: 60], `claude-opus-5-5` [B: 59].
- **Tier 2 (Strong Production):** `gpt-6.2-sol` [B: 57], `claude-sonnet-5-5` [B: 55], `gemini-4-hydrogen` [B: 54], `gpt-6.1-terra` [B: 51], `moonshotai/Kimi-K3.1-Pro` [B: 47], `deepseek-flash` [B: 41], `claude-haiku-5-5` [B: 37].
- **Tier 3 (Budget / High-Throughput):** `gpt-6-luna` [B: 28], `zai-org/GLM-5.3-Flash` [B: 28], `mistral-large-4-0` [B: 26], `gemini-3.5-flash-lite` [B: 12], `gemini-3.8-flash` [D], `mistral-small-4-0-26-03` [D].

### D. Code Generation (IDE Assistants, Bug Fixes, Refactoring)
- **Tier 1 (Frontier):** `claude-fable-5-2` [B: 65], `gpt-6.3-astra` [B: 64], `gemini-4-neon` [B: 62], `gemini-4-carbon` [B: 60], `claude-opus-5-5` [B: 59 — Anthropic primary agentic coding model].
- **Tier 2 (Strong Production):** `gpt-6.2-sol` [B: 57], `claude-sonnet-5-5` [B: 55], `gemini-4-hydrogen` [B: 54], `gpt-6.1-terra` [B: 51], `moonshotai/Kimi-K3.1-Pro` [B: 47], `deepseek-flash` [B: 41].
- **Tier 3 (Budget / High-Throughput):** `claude-haiku-5-5` [B: 37], `gpt-6-luna` [B: 28], `zai-org/GLM-5.3-Flash` [B: 28], `mistral-large-4-0` [B: 26], `gemini-3.8-flash` [D].

### E. RAG and Question Answering (Grounded Retrieval)
- **Tier 1 (Frontier):** `claude-fable-5-2` [B: 65], `gpt-6.3-astra` [B: 64], `gemini-4-neon` [B: 62], `gemini-4-carbon` [B: 60], `claude-opus-5-5` [B: 59].
- **Tier 2 (Strong Production):** `gpt-6.2-sol` [B: 57], `claude-sonnet-5-5` [B: 55], `gemini-4-hydrogen` [B: 54], `gpt-6.1-terra` [B: 51], `moonshotai/Kimi-K3.1-Pro` [B: 47], `deepseek-flash` [B: 41], `claude-haiku-5-5` [B: 37 — watch >100k pricing jump].
- **Tier 3 (Budget / High-Throughput):** `gpt-6-luna` [B: 28], `zai-org/GLM-5.3-Flash` [B: 28], `mistral-large-4-0` [B: 26], `gemini-3.5-flash-lite` [B: 12], `gemini-3.8-flash` [D], `mistral-small-4-0-26-03` [D].

### F. Agentic and Multi-Step Workloads (Tool Calling, Long-Horizon Plans)
- **Tier 1 (Frontier):** `claude-fable-5-2` [B: 65], `gpt-6.3-astra` [B: 64], `gemini-4-neon` [B: 62], `gemini-4-carbon` [B: 60], `claude-opus-5-5` [B: 59].
- **Tier 2 (Strong Production):** `gpt-6.2-sol` [B: 57], `claude-sonnet-5-5` [B: 55], `gemini-4-hydrogen` [B: 54], `gpt-6.1-terra` [B: 51], `moonshotai/Kimi-K3.1-Pro` [B: 47], `deepseek-flash` [B: 41 — DeepSeek 1214 explicitly targets long-horizon agent tasks].
- **Tier 3 (Restricted / Caution):** `claude-haiku-5-5` [B: 37], `zai-org/GLM-5.3-Flash` [B: 28], `mistral-large-4-0` [B: 26]. Models below AA 25 (`gemini-3.5-flash-lite` [12], `Muse-Glimmer-30B` [6], `mistral-small-4-0-26-03` [4], `openai/gpt-oss-120b` [4], `ministral-3-3b-25-12` [--], `openai/gpt-oss-20b` [--]) are **excluded** from automated multi-step agentic recommendations without user evals because compounding tool-loop failures negate token savings.

---

## 4. Unresolved Model Tier Limitations & Caveats

1. **Unscored Models (`[D]`):** `gemini-3.8-flash`, `ministral-3-3b-25-12`, and `openai/gpt-oss-20b` lack a current Artificial Analysis Intelligence Index v5 score in the 2026-12-18 leaderboard snapshot; in `src/lib/optimization/model-tiers.ts` and the UI results cards, these placements are flagged as `[D]` Provisional and accompanied by trace-eval disclaimers.
2. **Low Composite Score Outliers:** `deepseek-v4-pro` (`0813`, AA 23) scores below the newer `deepseek-flash` (`1214`, AA 41) despite higher pricing; TokenWise does not assume higher price implies higher capability.
3. **LMArena Inaccessible Scriptedly:** `lmarena.ai/leaderboard` returned HTTP 403 Forbidden during automated verification, so Elo ratings are excluded until inspected manually.
4. **No Equivalence Guarantee:** Model substitution **never guarantees identical production quality**; teams must evaluate 50–200 real production traces before switching models.
