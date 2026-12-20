# TokenWise — System Architecture

**Product:** TokenWise (By Meterline)  
**Status:** Day 3 Checkpoint (2026-12-20) — Landing page, `/optimizer` multi-workload calculator, deterministic 5-lever cost engine, Recharts results dashboard, validated `POST /api/intake` Groq route + atomic Redis Lua `$5/day` spend guard are implemented and verified by 39 automated tests; Supabase lead/report persistence, Resend transactional email, public `/report/[id]` routes, and Vercel production deployment are planned for Days 4–6.

---

## 1. Product Overview

TokenWise is a free, no-login LLM Cost Optimization and Intelligence Platform built as a lead-generation engine for Meterline (fictional committed-use API capacity and routing gateway provider). Visitors describe their LLM API workload in plain English or via structured inputs, review extracted assumptions, and receive a deterministic monthly/annual savings breakdown across model downgrades, prompt caching, batch processing, intelligent routing, and Meterline's flat 20% committed-use capacity discount.

---

## 2. Implemented vs. Planned Boundary

| Layer / Capability | Current Status (2026-12-20) | Target / Verification |
| :--- | :--- | :--- |
| Next.js App Router shell, landing page (`/`) | **Implemented & verified** | Chrome QA + Vitest |
| Typed provider pricing catalog (`src/lib/pricing/catalog.ts`) | **Implemented & verified** | Live audited `2026-12-18` + Zod tests |
| Multi-line structured workload form + versioned `localStorage` persistence | **Implemented & verified** | `OptimizerWorkspace` + reload QA |
| Deterministic cost engine (`src/lib/optimization/`, 5 non-overlapping levers) | **Implemented & verified** | 15 unit tests (`tests/cost-engine.test.ts`) |
| Plain-English AI intake API (`/api/intake`, `intake-service.ts`, `budget-guard.ts`) | **Implemented (awaiting live keys)** | Fails closed `503` without keys; 13 mocked tests |
| Results dashboard, Recharts charts, >$1k / <$50 threshold messaging | **Implemented & verified** | UI tests + `320px–1440px` mobile QA |
| Lead capture, Supabase storage, Resend transactional email | **Planned** | Day 4 |
| Public `/report/[id]` route + dynamic Open Graph image (`next/og`) | **Planned** | Day 4 |

---

## 3. System Architecture (Implemented + Planned)

```mermaid
flowchart TD
    Visitor["Visitor Browser (Next.js App Router)"] -->|"GET /"| Landing["Landing Page (Static)"]
    Visitor -->|"GET /optimizer"| Optimizer["Optimizer Workspace (/optimizer)"]

    Optimizer -->|"1. Plain-English text"| IntakeAPI["POST /api/intake (intake-service.ts)"]
    IntakeAPI -->|"2a. Check missing creds"| MissingCreds["503 AI_SERVICE_UNAVAILABLE -> Manual Fallback"]
    IntakeAPI -->|"2b. SHA-256 IP Rate Limit + Concurrency Lease + Lua Reserve ($5/day UTC key)"| Redis["Upstash Redis (budget-guard.ts)"]
    Redis -->|"Cap exceeded or rate-limited"| Fallback["429 Cap/Rate-Limit -> Manual Form Fallback"]
    Redis -->|"Budget reserved"| Groq["Groq API (openai/gpt-oss-20b strict json_schema, 8s Timeout)"]
    Groq -->|"Timeout / Invalid JSON"| Fallback
    Groq -->|"3. Validated by Zod + Reconcile Usage"| ReviewUI["AiIntakePanel: User Reviews Explicit/Inferred/Missing"]

    Optimizer -->|"Manual input or confirmed drafts"| CostEngine["Deterministic Cost Engine (src/lib/optimization/)"]
    PricingCatalog["Pricing Catalog & MODEL_TIERS matrix"] --> CostEngine

    CostEngine -->|"4. Instant Results (No Email Wall)"| ResultsUI["ResultsDashboard & SavingsCharts (Recharts)"]
    ResultsUI -->|"5. Optional Save / Lead Capture (Planned Day 4)"| LeadAPI["POST /api/reports (Planned)"]
    LeadAPI -->|"IP Rate Limit"| Redis
    LeadAPI -->|"Store report + lead PII"| Postgres["Supabase PostgreSQL (Planned)"]
    LeadAPI -->|"Send report link"| Resend["Resend Transactional Email (Planned)"]

    Visitor -->|"GET /report/[id] (Planned Day 4)"| PublicReport["Public Shareable Report (PII Stripped)"]
    PublicReport -->|"Read non-PII columns"| Postgres
    PublicReport -->|"GET /report/[id]/opengraph-image"| OG["Dynamic OG Image (next/og)"]
```

---

## 4. Technology Stack Justification

| Choice | Why Selected | Alternatives Considered |
| :--- | :--- | :--- |
| **Next.js 16 (App Router) + React 19** | Unified full-stack framework: static landing/optimizer shells, Server Route Handlers (`POST /api/intake`) keeping keys server-side, planned `next/og` cards, zero-config Vercel deploy. | Separate Vite SPA + Express backend (rejected: unnecessary dual-repo/CORS overhead). |
| **TypeScript (strict mode)** | Prevents token-unit mismatches (`per1M`), enforces non-null pricing checks (`noUncheckedIndexedAccess`), and shares schemas cleanly across UI, engine, API, and tests. | Plain JavaScript (rejected: high risk of silent `NaN` or missing-field math bugs). |
| **React Hook Form + Zod + Tailwind v4 + Recharts + Lucide** | Accessible multi-workload state with strict `zodResolver` validation, deterministic responsive charting with table equivalents, and minimal CSS runtime overhead. | Heavy component suites (rejected: bloated client bundle hurts mobile Lighthouse). |
| **Vitest + JSDOM + Testing Library** | Native TypeScript/ESM test suite verifying 15 deterministic cost invariants and 13 mocked AI/budget edge cases without spending API credits. | Jest (rejected: slower ESM setup with Next.js 16). |
| **Groq (`openai/gpt-oss-20b`) + Upstash Redis REST Lua** | Sub-0.2¢ constrained `json_schema` strict extraction paired with atomic cross-instance Lua microdollar reservations enforcing the hard `$5/day` cap. | In-memory Map counters (rejected: unsafe across concurrent lambdas). |
| **Planned (Day 4): Supabase Postgres + Resend** | Managed persistent storage separating PII (`leads`) from public snapshots (`reports`) plus transactional report links. | Client-only sharing (rejected: cannot strip PII server-side or trigger emails). |

---

## 5. Data Flow: Plain-English Input to Final Report

1. **Intake (`POST /api/intake` or Manual Entry):** Visitor enters free-text workload description (max 3,000 characters) or skips directly to the multi-workload manual form (persisted automatically to versioned `localStorage`).
2. **AI Extraction (Server-Side Only):** `POST /api/intake` verifies `GROQ_API_KEY` and Upstash Redis configuration (returning `503 AI_SERVICE_UNAVAILABLE` if unconfigured), validates input length, checks SHA-256 IP rate limit (`6 rpm`), acquires a concurrency lease (`max 5`), atomically reserves worst-case request cost from the `$5/day` UTC budget key, and calls Groq (`openai/gpt-oss-20b`, `strict: true` `json_schema`) with an 8-second `AbortController` timeout.
3. **Schema Validation & Review (`AiIntakePanel.tsx`):** Raw LLM output is validated with strict Zod rules (`RawAiIntakeResponseSchema`) and catalog cross-checking (`normalizeExtractedWorkloads`). Every field carries `"explicit" | "inferred" | "missing"` provenance badges so the user edits and confirms all inputs **before** cost math runs.
4. **Deterministic Calculation (`src/lib/optimization/`):** Pure TypeScript functions execute sequentially (`model downgrade -> prompt caching -> batch API -> intelligent routing -> optional 20% Meterline committed capacity`) on remaining expenditure using `src/lib/pricing/catalog.ts` and `model-tiers.ts`.
5. **Results & Planned Save Flow:** Results render immediately (`ResultsDashboard.tsx` + Recharts + threshold CTAs for `>$1k`, `$50–$1k`, `<$50`, `$0`). Persistent save/email/public share links (`POST /api/reports`, `/report/[id]`) are planned for Day 4.

---

## 6. Separation of AI Intake from Deterministic Calculations

- **Strict Boundary:** The LLM is **never** asked to look up prices, perform arithmetic, recommend models, or estimate dollar savings. Its sole responsibility is natural-language-to-JSON extraction of workload parameters.
- **Why:** LLMs hallucinate pricing numbers, confuse per-1M vs per-1K units, and double-count overlapping discounts. Keeping math in pure, unit-tested TypeScript functions guarantees reproducible, auditable results and lets the entire app operate seamlessly when AI is disabled or rate-limited.

---

## 7. Proposed Database Structure (Planned Day 4 — Supabase PostgreSQL)

Two normalized tables keep public report reads cleanly separated from lead PII:

```sql
-- Publicly shareable workload & calculation snapshot (no PII)
CREATE TABLE reports (
  id TEXT PRIMARY KEY, -- 10-char nanoid / slug
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  workload_lines JSONB NOT NULL,
  results_summary JSONB NOT NULL, -- currentSpend, optimizedSpend, annualSavings, leverBreakdown
  pricing_snapshot_date DATE NOT NULL
);

-- Private lead capture table (never exposed to public /report/[id] queries)
CREATE TABLE leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  company_name TEXT,
  role TEXT,
  spend_band TEXT,
  alert_only BOOLEAN NOT NULL DEFAULT FALSE, -- true for <$50/mo price-drop alerts
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 8. Proposed Report Privacy Model

- Public URLs (`/report/[id]`) query **only** the `reports` table via a server component or minimal projection DTO.
- `email`, `company_name`, `role`, and `spend_band` reside solely in `leads`, protected by Supabase Row Level Security (RLS enabled with no `anon` read policy; writes and reads occur through server-side routes using `SUPABASE_SERVICE_ROLE_KEY`).
- Dynamic Open Graph images (`/report/[id]/opengraph-image`) render only aggregate savings, model names, and volume context—never company names or email addresses.

---

## 9. Proposed Transactional Email Flow (Planned Day 4)

1. User submits email (+ optional company, role, spend band) on the results view.
2. `POST /api/reports` validates payload with Zod, enforces IP rate limit, inserts into `reports` and `leads`, and dispatches an email via Resend containing the unique report link (`https://<domain>/report/[id]`) and a summary of top savings levers.
3. If Resend fails transiently, the saved report URL is still returned directly in the UI with a clear notice so the user never loses their report.

---

## 10. Rate-Limiting & Atomic $5/Day LLM Budget Enforcement (`src/lib/ai/budget-guard.ts`)

### A. Per-IP Rate Limiting & Concurrency
- **Intake endpoint (`POST /api/intake`):** Upstash Redis fixed-minute counter (`tokenwise:rl:ip:<sha256_prefix>:<minute>`, default **6 requests/minute/IP**), max prompt length **3,000 characters**, and distributed concurrency lease (`maxConcurrent = 5`).
- **Lead/Report endpoint (`POST /api/reports`, Planned Day 4):** Sliding window limit + honeypot check to block automated spam.

### B. Atomic Daily LLM Spend Cap (`<= $5.00/day`) Under Concurrency
A naive read-then-increment check allows concurrent requests to race past the $5.00 ceiling. In `src/lib/ai/budget-guard.ts`, an atomic Upstash Redis Lua script executes in integer microdollars (`1 USD = 1,000,000`, cap clamped `<= 5,000,000`) against UTC-dated keys (`tokenwise:llm:budget:YYYY-MM-DD`, 26-hour TTL):
1. **Pre-Request Conservative Reservation:** Computes worst-case microdollar ceiling (`(4,000 * inputRate + 1,500 * outputRate) * 1.25`) and runs atomic `EVAL` checking `current + reserve <= cap`. Rejects immediately with `429 DAILY_BUDGET_EXHAUSTED` if exceeded.
2. **Conservative Post-Request Reconciliation:** Refunds `(reserved - actual)` **only** when Groq returns numeric token usage. If Groq times out, drops the connection, or omits usage, the conservative reservation is retained cleanly so concurrent timeouts cannot overspend `$5/day`.
3. **Fail-Closed Without Shared Redis:** Missing `GROQ_API_KEY` or Redis credentials returns `503 AI_SERVICE_UNAVAILABLE` rather than using an unsafe per-process counter.

---

## 11. LLM Timeout & Manual Fallback Strategy

- Wraps Groq `fetch` inside an `AbortController` with an **8,000 ms** timeout (`504 PROVIDER_TIMEOUT`), bounded `max_completion_tokens: 1500`, and `response_format: { type: "json_schema", strict: true }`.
- Validates output with `RawAiIntakeResponseSchema` and `normalizeExtractedWorkloads()`.
- On any credential absence, timeout, rate limit, provider error, or invalid JSON/schema, `/optimizer` keeps all existing manual workloads intact and switches seamlessly into manual editing.

---

## 12. Scaling Approach for 10,000 Reports / Day

At 10,000 reports/day (~7 requests/minute average, ~30–50 requests/minute peak):
- **Compute:** Deterministic cost calculations take <1 ms CPU time in Next.js serverless/edge functions and scale horizontally on Vercel with zero database locks.
- **Database:** 10k rows/day (~300k/month) fits comfortably on PostgreSQL; add a B-tree index on `reports(created_at)` and `leads(report_id)`, use connection pooling (Supavisor / PgBouncer), and cache immutable `GET /report/[id]` responses at the CDN (`Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400`).
- **OG Image Caching:** Cache generated `/report/[id]/opengraph-image` responses aggressively on Vercel Edge Network since report snapshots are immutable.
- **LLM Intake Cost at 10k/day:** Even if 50% of visitors use AI intake (5,000 calls/day), at ~800 input + ~350 output tokens per call on a fast low-cost Groq model (e.g., `openai/gpt-oss-20b` at $0.17/$0.36 per 1M tokens), 5,000 calls cost roughly `5000 * (0.0008*0.17 + 0.00035*0.36) = ~$1.31/day`. To raise throughput while keeping abuse bounded in production, add Cloudflare Turnstile before `/api/intake` and deduplicate identical normalized inputs in Redis for 24 hours.

---

## 13. Security Considerations

- All provider keys (`GROQ_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `UPSTASH_REDIS_REST_TOKEN`) stay strictly server-side; **zero** secrets in `NEXT_PUBLIC_` env vars or client bundles.
- Validate all API payloads with Zod before touching DB or external APIs; reject oversized payloads (`> 1,500` chars on intake).
- Strip PII (`email`, `company_name`, `role`) at the database query layer for public report routes.
- Escape/sanitize all user-supplied text in transactional emails and React views (React JSX auto-escapes; validate URLs/domains).

---

## 14. Known Limitations & Unresolved Decisions (As of 2026-12-20)

1. **Provider Catalog Ambiguities:** DeepSeek lists only two active text models (`deepseek-v4-pro` and `deepseek-flash`) and no native Batch API; Groq's Meta Llama models moved to Enterprise/Contact Sales, leaving two GA self-serve models (`gpt-oss-120b` and `gpt-oss-20b`), so Together AI (`Kimi-K3.1-Pro`, `Muse-Glimmer-30B`, `GLM-5.3-Flash`) provides full 3-tier GA open-weight coverage.
2. **Unscored Models on Public Leaderboards:** `gemini-3.8-flash`, `ministral-3-3b-25-12`, and `openai/gpt-oss-20b` lack AA Intelligence Index v5 scores in the 2026-12-18 leaderboard snapshot, and `lmarena.ai/leaderboard` returned HTTP 403 to direct scripted access; `model-tiers.ts` marks these `[D]` Provisional and displays trace-validation caveats in results.
3. **External Runtime Provisioning Pending:** `GROQ_API_KEY`, `UPSTASH_REDIS_*`, `SUPABASE_*`, and `RESEND_*` credentials are not yet populated locally; live AI intake fails closed safely (`503`) until runtime credentials are configured, while manual workload modeling, deterministic optimization, and results visualization run fully offline.
