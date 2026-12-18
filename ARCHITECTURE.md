# TokenWise — System Architecture

**Product:** TokenWise (By Meterline)  
**Status:** Day 1 Foundation (Landing page, typed pricing catalog, CI, and architectural design implemented; intake AI, deterministic cost engine, persistence, email, and public reports planned for Days 2–5).

---

## 1. Product Overview

TokenWise is a free, no-login LLM Cost Optimization and Intelligence Platform built as a lead-generation engine for Meterline (fictional committed-use API capacity and routing gateway provider). Visitors describe their LLM API workload in plain English or via structured inputs, review extracted assumptions, and receive a deterministic monthly/annual savings breakdown across model downgrades, prompt caching, batch processing, intelligent routing, and Meterline's flat 20% committed-use capacity discount.

---

## 2. Implemented vs. Planned Boundary

| Layer / Capability | Day 1 Status | Planned Target |
| :--- | :--- | :--- |
| Next.js App Router shell, landing page, `/optimizer` foundation | **Implemented** | — |
| Typed provider pricing catalog & Zod validation (`src/lib/pricing/`) | **Implemented** | Day 2 engine integration |
| Multi-line structured workload form + reload persistence | Planned | Day 2 |
| Deterministic cost engine (5 levers, non-double-counting order) | Planned | Day 2 |
| Plain-English AI intake API (`/api/intake`) + Groq + fallback | Planned | Day 3 |
| Results view, Recharts lever chart, >$1k / <$50 honesty logic | Planned | Day 3 |
| Lead capture, Supabase storage, Resend email, Upstash rate/budget cap | Planned | Day 4 |
| Public `/report/[id]` route + dynamic Open Graph image (`next/og`) | Planned | Day 4 |

---

## 3. Proposed System Architecture

```mermaid
flowchart TD
    Visitor["Visitor Browser (Next.js App Router)"] -->|"GET /"| Landing["Landing Page (SSR/Static)"]
    Visitor -->|"GET /optimizer"| Optimizer["Optimizer Workspace (/optimizer)"]

    Optimizer -->|"1. Plain-English text (Planned Day 3)"| IntakeAPI["POST /api/intake (Server Route)"]
    IntakeAPI -->|"2a. Check IP rate limit + reserve worst-case cost"| Redis["Upstash Redis (Atomic Lua Budget & Rate Limit)"]
    Redis -->|"Cap exceeded or rate-limited"| Fallback["Return 429 / Cap-Hit -> Manual Form Fallback"]
    Redis -->|"Budget reserved"| Groq["Groq API (Structured JSON Extraction, 8s Timeout)"]
    Groq -->|"Timeout / Invalid JSON"| Fallback
    Groq -->|"3. Validated by Zod Schema"| ReviewUI["User Reviews & Edits Inferred Fields"]

    Optimizer -->|"Manual input or edited AI output"| CostEngine["Deterministic Cost Engine (Pure TypeScript)"]
    PricingCatalog["Typed Pricing Catalog & Quality Tiers"] --> CostEngine

    CostEngine -->|"4. Instant Results (No Email Required)"| ResultsUI["Results Dashboard & Lever Breakdown"]
    ResultsUI -->|"5. Optional Save / Lead Capture (Planned Day 4)"| LeadAPI["POST /api/reports (Server Route)"]
    LeadAPI -->|"IP Rate Limit"| Redis
    LeadAPI -->|"Store report + lead PII"| Postgres["Supabase PostgreSQL"]
    LeadAPI -->|"Send report link"| Resend["Resend Transactional Email"]

    Visitor -->|"GET /report/[id] (Planned Day 4)"| PublicReport["Public Shareable Report (PII Stripped)"]
    PublicReport -->|"Read non-PII columns"| Postgres
    PublicReport -->|"GET /report/[id]/opengraph-image"| OG["Dynamic OG Image (next/og)"]
```

---

## 4. Technology Stack Justification

| Choice | Why Selected | Alternatives Considered |
| :--- | :--- | :--- |
| **Next.js (App Router) + React 19** | Unified full-stack framework: static/SSR landing page for high Lighthouse mobile scores, Server Route Handlers for secret-safe LLM/DB calls, built-in `next/og` for dynamic Open Graph cards, zero-config Vercel deploy. | Separate Vite SPA + Express backend (rejected: unnecessary dual-repo/CORS overhead in 6-day build). |
| **TypeScript (strict mode)** | Prevents token-unit mismatches (`per1M` vs `per1K`), enforces non-null pricing checks (`noUncheckedIndexedAccess`), and shares schemas cleanly between UI, API, and tests. | Plain JavaScript (rejected: high risk of silent `NaN` or missing-field math bugs). |
| **Tailwind CSS v4 + Lucide React** | Rapid, consistent design tokens with minimal runtime CSS overhead and accessible vector icons, avoiding bloated UI kits or prebuilt dashboard templates. | MUI / Chakra UI (rejected: heavier client JS bundle hurts mobile Lighthouse performance). |
| **Zod** | Single source of truth for runtime validation of the pricing catalog (Day 1), workload form inputs (Day 2), and untrusted LLM JSON output (Day 3). | Manual `typeof` checks (rejected: brittle and verbose). |
| **Vitest** | Fast native TypeScript test runner without Babel/Jest friction, enabling thorough unit tests for pricing integrity, cost math, and LLM schema validation. | Jest (rejected: slower ESM/TS setup with Next.js 16). |
| **Planned: Supabase Postgres, Groq, Resend, Upstash Redis** | Managed serverless tiers with zero infrastructure ops: Postgres for durable reports/leads, Groq for low-latency JSON extraction, Resend for transactional delivery, Upstash Redis for atomic cross-instance rate limiting and daily spend locks. | In-memory Map rate limiter (rejected: fails across serverless cold starts and concurrent lambdas). |

---

## 5. Data Flow: Plain-English Input to Final Report (Planned Days 2–4)

1. **Intake:** Visitor enters free-text workload description (max 1,500 characters) or skips directly to the manual form.
2. **AI Extraction (Server-Side Only):** `POST /api/intake` validates input length, checks IP rate limit, atomically reserves worst-case request cost from the $5/day budget, and calls Groq with strict JSON schema instructions and an 8-second `AbortController` timeout.
3. **Schema Validation & Review:** Raw LLM output is parsed and validated with Zod. Every field marked `inferred: true` is highlighted in the UI so the user must review and confirm/edit requests, tokens, task type, and cache/batch percentages **before** cost math runs.
4. **Deterministic Calculation:** Pure TypeScript functions read from the verified pricing catalog (`src/lib/pricing/catalog.ts`) and quality tier rules (`MODEL_TIERS.md`) to compute baseline spend and ordered lever savings.
5. **Results & Optional Save:** Results render immediately with no login or email wall. Only if the user chooses to save/email their report does `POST /api/reports` persist the lead + report and email the private/shareable link.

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

## 10. Proposed Rate-Limiting & Atomic $5/Day LLM Budget Enforcement (Planned Days 3–4)

### A. Per-IP Rate Limiting
- **Intake endpoint (`/api/intake`):** Sliding window of **5 requests / 10 minutes / IP** and **15 requests / day / IP**, plus max prompt length of **1,500 characters**.
- **Lead/Report endpoint (`/api/reports`):** Sliding window of **5 submissions / hour / IP** + honeypot field to block automated spam.

### B. Atomic Daily LLM Spend Cap (`<= $5.00/day`) Under Concurrency
A naive read-then-increment check allows concurrent requests to race past the $5.00 ceiling. To guarantee hard enforcement under concurrency across serverless instances:

1. **Pre-Request Worst-Case Reservation (Redis Lua Script):**
   - Keyed by UTC date: `llm:budget:YYYY-MM-DD` (stored in integer **microdollars**, `$1.00 = 1,000,000` units, to avoid floating-point drift; TTL 48 hours).
   - Compute deterministic worst-case request cost **before** calling Groq:
     $$\text{maxCostMicros} = \lceil \text{maxInputTokens} \times p_{\text{in}} + \text{maxOutputTokens} \times p_{\text{out}} \rceil$$
     (with `maxInputTokens` capped at ~1,000 tokens and `maxOutputTokens` capped via `max_tokens: 1000` on the provider call).
   - An atomic Redis Lua script checks `current + maxCostMicros <= 5_000_000`. If exceeded, it immediately rejects and does **not** invoke the LLM. Otherwise it atomically increments `current` by `maxCostMicros`.
2. **Post-Request Reconciliation:**
   - Using token `usage` returned by Groq, compute `actualCostMicros` and atomically decrement `(maxCostMicros - actualCostMicros)` back to the daily key (clamped at 0). If the LLM call errors before returning usage, refund a conservative estimate or retain worst-case reservation safely.
3. **Cap-Hit Behavior:**
   - Return HTTP `429` with `{ code: "DAILY_BUDGET_CAP_REACHED", fallback: "manual" }`. The frontend displays a clear, non-alarming banner explaining that today's free AI intake quota is full and seamlessly opens the manual workload form (which requires zero LLM calls).

---

## 11. LLM Timeout & Manual Fallback Strategy

- Wrap the Groq `fetch`/SDK call in an `AbortController` with an **8-second timeout**.
- Set `temperature: 0` and enforce JSON mode / structured output.
- Parse JSON and validate against the strict Zod intake schema (rejecting negative numbers, unknown task types, or empty arrays).
- On network failure, timeout, HTTP 429, or schema failure, fall back immediately to the manual workload builder with any non-empty prompt preserved so the user can fill in values without losing context.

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

## 14. Known Limitations & Unresolved Decisions (Day 1)

1. **Provider Catalog Ambiguities:** DeepSeek lists only two active text models (`deepseek-v4-pro` and `deepseek-flash`) and no native Batch API; Groq's Meta Llama models moved to Enterprise/Contact Sales, leaving two GA self-serve models (`gpt-oss-120b` and `gpt-oss-20b`), so Together AI (`Kimi-K3.1-Pro`, `Muse-Glimmer-30B`, `GLM-5.3-Flash`) was added to provide full 3-tier GA open-weight coverage.
2. **Unscored Models on Public Leaderboards:** `gemini-3.8-flash`, `ministral-3-3b-25-12`, and `openai/gpt-oss-20b` lack AA Intelligence Index v5 scores in the 2026-12-18 leaderboard snapshot, and `lmarena.ai/leaderboard` returned HTTP 403 to direct scripted access; those placements remain gated conservatively until Day 2 engine lock-in.
3. **Database & Redis Provisioning:** Supabase, Resend, and Upstash credentials have not been provisioned yet (planned for Days 3–4).
