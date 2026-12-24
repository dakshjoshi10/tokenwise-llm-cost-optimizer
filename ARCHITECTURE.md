# TokenWise — System Architecture

**Product:** TokenWise (By Meterline)  
**Production URL:** https://tokenwise-llm-cost-optimizer-kappa.vercel.app/  
**Status:** Final Release Architecture (2026-12-24) — Deployed on Vercel (`main`) with all six mandatory MVP features implemented cleanly: landing page (`/`), persistent multi-workload optimizer (`/optimizer`), deterministic 5-lever cost engine, live Groq + Upstash Redis plain-English intake (`POST /api/intake`), lazy-loaded Recharts results dashboard, Supabase PostgreSQL migrations + RLS (`supabase/migrations/20261221_001_reports_and_leads.sql`), server-side report creation (`POST /api/reports`), threshold-aware lead capture + Resend transactional email (`POST /api/leads`), PII-stripped public reports (`/report/[id]`), and dynamic `next/og` social cards (`/report/[id]/opengraph-image`). Verified by **64 passing automated tests** and production Mobile Lighthouse (`100` Perf, `96–100` A11y, `100` BP); live Supabase persistence and Resend API calls await runtime credentials in `.env.local` and Vercel Project Settings.

---

## 1. Product Overview

TokenWise is a free, no-login LLM Cost Optimization and Intelligence Platform built as a lead-generation engine for Meterline (fictional committed-use API capacity and routing gateway provider). Visitors describe their LLM API workload in plain English or via structured inputs, review extracted assumptions, and receive a deterministic monthly/annual savings breakdown across model downgrades, prompt caching, batch processing, intelligent routing, and Meterline's flat 20% committed-use capacity discount.

---

## 2. Implemented vs. Pending Credentials Boundary

| Layer / Capability | Current Status (2026-12-24) | Target / Verification |
| :--- | :--- | :--- |
| Next.js App Router shell, landing page (`/`) | **Production verified on Vercel** | Mobile Lighthouse `100/96/100/100` + Vitest (`5` tests) |
| Typed provider pricing catalog (`src/lib/pricing/catalog.ts`) | **Live verified (`2026-12-23`)** | Verified `HTTP 200` on 7 official provider URLs + Zod tests |
| Multi-line structured workload form + versioned `localStorage` | **Production verified on Vercel** | `?preset=` demo handoff + inline baseline + Vitest (`4` tests) |
| Deterministic cost engine (`src/lib/optimization/`, 5 non-overlapping levers) | **Production & unit verified** | `16` unit tests (`tests/cost-engine.test.ts`) |
| Plain-English AI intake API (`POST /api/intake`, Groq + Upstash Redis) | **Production verified on Vercel** | Live Groq E2E on Vercel + `15` unit tests (`tests/ai-intake.test.ts`) |
| Results dashboard, async Recharts charts, threshold CTAs (`$0/$49.99/$50/$1k`) | **Production verified on Vercel** | 4 Recharts SVGs on Vercel + 7-viewport Chrome QA + threshold tests |
| Report persistence, lead capture & Resend email (`POST /api/reports`, `POST /api/leads`) | **Implemented & unit/Redis-verified; blocked on Supabase/Resend creds** | Fails closed `503` in prod & local; live Upstash locks (`1/5`); `16` tests |
| Public `/report/[id]` + dynamic `next/og` `/report/[id]/opengraph-image` | **Fallback production-verified (`1200x630`); DB reads blocked on Supabase creds** | Mobile Lighthouse `100/100/100` on `/report/sampleReport1234` + PNG tests |

---

## 3. System Architecture (All Six MVP Features)

```mermaid
flowchart TD
    Visitor["Visitor Browser (Next.js App Router)"] -->|"GET /"| Landing["Landing Page (Static)"]
    Visitor -->|"GET /optimizer"| Optimizer["Optimizer Workspace (/optimizer)"]

    Optimizer -->|"1. Plain-English text"| IntakeAPI["POST /api/intake (intake-service.ts)"]
    IntakeAPI -->|"2a. Missing creds / outage"| Fallback["503/504/429 -> Manual Form Fallback"]
    IntakeAPI -->|"2b. SHA-256 IP RPM + Concurrency + Lua Reserve ($5/day UTC key)"| Redis["Upstash Redis REST Lua (budget-guard.ts)"]
    Redis -->|"Cap exceeded or rate-limited"| Fallback
    Redis -->|"Budget reserved"| Groq["Groq API (openai/gpt-oss-20b, 8s Timeout)"]
    Groq -->|"3. Validated by Zod + Reconcile Usage"| ReviewUI["AiIntakePanel: User Reviews Explicit/Inferred/Missing"]

    Optimizer -->|"Manual input or confirmed drafts"| CostEngine["Deterministic Cost Engine (src/lib/optimization/)"]
    PricingCatalog["Pricing Catalog & MODEL_TIERS matrix"] --> CostEngine

    CostEngine -->|"4. Instant Results (No Email Wall)"| ResultsUI["ResultsDashboard, Threshold CTA, Share & Lead Capture"]
    ResultsUI -->|"5a. Share link"| ReportAPI["POST /api/reports (Server Recalculation + Allowlist Sanitizer)"]
    ResultsUI -->|"5b. Optional Lead Capture"| LeadAPI["POST /api/leads (Server Recalculation + Dedup + Retry)"]
    ReportAPI -->|"IP RPM (10/min)"| Redis
    LeadAPI -->|"IP RPM (5/min) + Email Hour Limit (5/hr)"| Redis
    ReportAPI -->|"Store sanitized snapshot"| Postgres["Supabase PostgreSQL (RLS Fail-Closed)"]
    LeadAPI -->|"Store private lead + email status"| Postgres
    LeadAPI -->|"Accept/Retry Email"| Resend["Resend Transactional Email"]

    Visitor -->|"GET /report/[id]"| PublicReport["Public Shareable Report (Sanitized Projection Only)"]
    PublicReport -->|"Read sanitized_report ONLY (service_role server-side)"| Postgres
    PublicReport -->|"GET /report/[id]/opengraph-image"| OG["Dynamic 1200x630 PNG (next/og)"]
```

---

## 4. Technology Stack Justification

| Choice | Why Selected | Alternatives Considered |
| :--- | :--- | :--- |
| **Next.js 16 (App Router) + React 19** | Unified full-stack framework: static landing/optimizer shells, Server Route Handlers (`POST /api/intake`) keeping keys server-side, planned `next/og` cards, zero-config Vercel deploy. | Separate Vite SPA + Express backend (rejected: unnecessary dual-repo/CORS overhead). |
| **TypeScript (strict mode)** | Prevents token-unit mismatches (`per1M`), enforces non-null pricing checks (`noUncheckedIndexedAccess`), and shares schemas cleanly across UI, engine, API, and tests. | Plain JavaScript (rejected: high risk of silent `NaN` or missing-field math bugs). |
| **React Hook Form + Zod + Tailwind v4 + Recharts + Lucide** | Accessible multi-workload state with strict `zodResolver` validation, deterministic responsive charting with table equivalents, and minimal CSS runtime overhead. | Heavy component suites (rejected: bloated client bundle hurts mobile Lighthouse). |
| **Vitest + JSDOM + Testing Library** | Native TypeScript/ESM test suite verifying 16 deterministic cost invariants, 15 AI/budget edge cases, and 33 UI/persistence/email/OG tests without spending API credits. | Jest (rejected: slower ESM setup with Next.js 16). |
| **Groq (`openai/gpt-oss-20b`) + Upstash Redis REST Lua** | Sub-0.2¢ constrained JSON extraction paired with atomic cross-instance Lua microdollar reservations enforcing the hard `$5/day` cap + per-lead email locks. | In-memory Map counters (rejected: unsafe across concurrent lambdas). |
| **Supabase Postgres + Resend** | Managed persistent storage separating PII (`leads`) from public snapshots (`reports`) with fail-closed RLS (`supabase/migrations/`) plus transactional report links. | Client-only sharing (rejected: cannot strip PII server-side or trigger emails). |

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

## 7. Database Structure (`supabase/migrations/20261221_001_reports_and_leads.sql`)

Two normalized PostgreSQL tables isolate immutable public snapshots from private lead records:
- **`public.reports`**: Stores `id` (UUID PK), cryptographic `public_id` (`12–32` chars URL-safe), `visibility` (`public | private | revoked`), optional `expires_at`, `pricing_catalog_version`, `pricing_verified_date`, nonnegative financial totals, `threshold_tier`, allowlist-sanitized `sanitized_report` JSONB, and `idempotency_hash`.
- **`public.leads`**: Stores private `id` (UUID PK), `report_id` FK (`ON DELETE CASCADE`), `name`, `email`, `company_name`, `role`, `monthly_spend_band`, `requested_action`, `consent_accepted`, `email_status` (`pending | accepted | failed`), `email_provider_id`, `email_error`, `created_at`, `updated_at`, and `UNIQUE (report_id, email, requested_action)` to support idempotent email retries without duplicate lead rows.

---

## 8. Implemented Report Privacy & RLS Model

- Both `public.reports` and `public.leads` enable PostgreSQL Row Level Security (`ENABLE ROW LEVEL SECURITY`) with `REVOKE ALL ON ... FROM anon, authenticated` and zero permissive client policies.
- Privileged reads/writes use `SUPABASE_SERVICE_ROLE_KEY` exclusively inside server modules (`src/lib/db/repository.ts`).
- `sanitizeReportForPublic` (`src/lib/reports/sanitize.ts`) enforces an explicit allowlist DTO replacing user-entered workload names with generic task labels (`Workload 1 — Chat`), guaranteeing emails, company names, and proprietary workload names never reach `/report/[id]` or `/report/[id]/opengraph-image`.

---

## 9. Implemented Transactional Email Flow (`src/lib/leads/lead-service.ts` & `src/lib/email/`)

1. User submits optional lead capture form after seeing results; `POST /api/leads` enforces body size (`<=32KB`), Zod schema validation (`CreateLeadRequestSchema`), fail-closed IP rate limits (`5/min`), and `5/hr` email caps via Upstash Redis.
2. Associated report is verified by `reportPublicId` or recalculated cleanly server-side from validated `workloads` + `assumptions` (with orphan report cleanup on lead insert error).
3. Lead row persists **before** calling Resend with an 8-second timeout and scoped `Idempotency-Key`; HTML emails escape user strings via `escapeHtml()` and omit tracking pixels. Failed deliveries store `email_status = 'failed'` so users can trigger a controlled retry without duplicating leads.

---

## 10. Rate-Limiting & Atomic $5/Day LLM Budget Enforcement (`src/lib/ai/budget-guard.ts`)

### A. Per-IP Rate Limiting & Concurrency
- **Intake endpoint (`POST /api/intake`):** Upstash Redis fixed-minute counter (`tokenwise:rl:ip:<sha256_prefix>:<minute>`, default **6 requests/minute/IP**), max prompt length **3,000 characters**, and distributed concurrency lease (`maxConcurrent = 5`).
- **Report & Lead endpoints (`POST /api/reports`, `POST /api/leads`):** Namespaced Redis counters (`tokenwise:rl:reports:` at **10 req/min/IP**, `tokenwise:rl:leads:` at **5 req/min/IP**, and `tokenwise:rl:email:` at **5 emails/hr/IP**), failing closed (`503`) if Redis is unavailable without blocking local optimization math.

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
- Strict HTTP response security headers applied in `next.config.ts` (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `X-DNS-Prefetch-Control: off`, `poweredByHeader: false`).
- Validate all API payloads with strict Zod schemas before touching DB or external APIs; reject oversized payloads (`> 1,500` chars on AI intake; `> 32KB` on `/api/reports` and `/api/leads`) and reject manipulated financial totals.
- Enforce multi-tier Upstash Redis abuse guards on `/api/leads` email dispatch: per-IP rate limits (`5/min` lead, `5/hr` email), per-recipient SHA-256 hourly limit (`3/hr`), global daily cap (`80/UTC day`), and an atomic per-lead Redis concurrency lock (`tokenwise:lock:email:<leadId>`) so concurrent double-clicks cannot bypass email idempotency.
- Guard inline report rollback via `deleteReportIfOrphaned` (checking zero child leads before deleting) and recover from Postgres `23505` unique-constraint races on `idempotency_hash` / `(report_id, email, requested_action)`.
- Strip PII (`email`, `company_name`, `role`, custom workload titles) via an explicit allowlist sanitizer (`src/lib/reports/sanitize.ts`) and keep fail-closed RLS (`REVOKE ALL FROM anon, authenticated`) on Supabase tables.
- Escape/sanitize all user-supplied text in transactional emails and React views; derive canonical share/email links from trusted `APP_URL` / `NEXT_PUBLIC_APP_URL` rather than untrusted HTTP `Host` headers.

---

## 14. Known Limitations & Unresolved Decisions (As of 2026-12-22)

1. **Provider Catalog Ambiguities:** DeepSeek lists only two active text models (`deepseek-v4-pro` and `deepseek-flash`) and no native Batch API; Groq's Meta Llama models moved to Enterprise/Contact Sales, leaving two GA self-serve models (`gpt-oss-120b` and `gpt-oss-20b`), so Together AI (`Kimi-K3.1-Pro`, `Muse-Glimmer-30B`, `GLM-5.3-Flash`) provides full 3-tier GA open-weight coverage.
2. **Unscored Models on Public Leaderboards:** `gemini-3.8-flash`, `ministral-3-3b-25-12`, and `openai/gpt-oss-20b` lack AA Intelligence Index v5 scores in the 2026-12-18 leaderboard snapshot, and `lmarena.ai/leaderboard` returned HTTP 403 to direct scripted access; `model-selection.ts` and `routing.ts` exclude unscored `[D]` models from automated primary recommendations and routing.
3. **Supabase & Resend Runtime Credentials Pending:** `GROQ_API_KEY` and `UPSTASH_REDIS_*` are live-verified in `.env.local`; `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, and `RESEND_FROM_EMAIL` remain empty in `.env.local`, so `/api/reports`, `/api/leads`, and live DB report lookups fail closed cleanly with `503` while local analysis runs offline.
4. **Vercel Production Deployment & Lighthouse Pending:** `vercel` CLI is unauthenticated locally; production URL Open Graph crawling and mobile Lighthouse measurements (`>= 85/90/90`) execute immediately once deployed to Vercel.
