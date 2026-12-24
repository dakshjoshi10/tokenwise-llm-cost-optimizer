# TokenWise — By Meterline

[![CI](https://github.com/dakshjoshi10/tokenwise-llm-cost-optimizer/actions/workflows/ci.yml/badge.svg)](https://github.com/dakshjoshi10/tokenwise-llm-cost-optimizer/actions/workflows/ci.yml)

**Candidate:** Daksh Joshi · **Track:** Credex Web Development Internship (Round 1 — Meterline)

TokenWise is a free LLM Cost Optimization and Intelligence Platform built for developers, engineering leads, and startup founders running production AI workloads. Most engineering teams pick a flagship model at launch and leave every workload—including high-volume ticket tagging and simple extraction—on uncached frontier calls without batching or routing. TokenWise solves this by converting plain-English or structured workload configurations into an auditable monthly/annual spend breakdown, pairing verified provider rate cards with task-specific quality tiers so teams capture defensible savings without risking output reliability.

> **Release & Integration Status (24 December 2026):** Deployed live at **https://tokenwise-llm-cost-optimizer-kappa.vercel.app/** with Groq (`openai/gpt-oss-20b`), Upstash Redis `$5/day` atomic budget/rate guards, **64 passing automated tests**, Mobile Lighthouse **100 / 96–100 / 100**, and all six MVP features implemented in code. Live Supabase persistence, live Resend email delivery, 3 genuine customer interviews (`CUSTOMER_CONVERSATIONS.md`), personal `RETRO.md` ratings / `BUILD_LOG.md` hours, and demo video recording await external service credentials / candidate inputs prior to Google Form submission.

---

## Repository, Deployed URL & Demo

- **Candidate:** Daksh Joshi
- **GitHub Repository:** https://github.com/dakshjoshi10/tokenwise-llm-cost-optimizer
- **Live Deployed URL:** https://tokenwise-llm-cost-optimizer-kappa.vercel.app/
- **Demo Video:** *Not yet recorded — final 2m 30s walkthrough script in [DEMO_SCRIPT.md](./DEMO_SCRIPT.md).*

### Core MVP Features (All 6 Implemented)

1. **Multi-Line Workload Input & 6-Provider Catalog:** Supports OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and hosted open-weight inference (Groq + Together AI) with versioned `localStorage` persistence, interactive 4-scenario landing explorer, and live inline deterministic baseline estimates (`WorkloadCard`).
2. **Plain-English AI Intake (`POST /api/intake`):** Powered by Groq (`openai/gpt-oss-20b`) structured JSON output validated with Zod; surfaces `Explicit` / `Inferred` / `Missing` provenance badges for review before any cost calculation, with full manual fallback.
3. **Deterministic 5-Lever Cost Engine (`src/lib/optimization/`):** Evaluates model downgrade, prompt caching, async 24h batching, intelligent routing, and Meterline's optional 20% committed-capacity scenario strictly sequentially with zero double-counting.
4. **Financial Analytics Results Dashboard:** Executive KPI cards (`tabular-nums`), lazy-loaded Recharts comparisons with accessible table equivalents, top-3 eligible alternatives backed by `MODEL_TIERS.md`, and assignment threshold CTAs (`>$1k`, `$50–$1k`, `<$50`, `$0`).
5. **Lead Capture & Multi-Tier Abuse Guards (`POST /api/leads`):** Post-value lead capture separated cleanly into Supabase PostgreSQL (`leads` with RLS) paired with Resend transactional HTML/plain-text emails, protected by Upstash Redis per-IP, per-recipient, global daily caps, and per-lead atomic send locks (`tokenwise:lock:email:<leadId>`).
6. **PII-Stripped Public Reports & Dynamic OG Cards (`/report/[id]`):** Immutable snapshots stripped via allowlist sanitizer (`Workload N — <Task Label>`) with dynamic 1200×630 PNG social cards (`/report/[id]/opengraph-image`).
- **Screenshots (`docs/screenshots/`):**
  - `docs/screenshots/00-landing-desktop.png` — Polished TokenWise landing page & illustrative preview (`1440px`)
  - `docs/screenshots/00b-landing-mobile.png` — Responsive mobile landing layout & hamburger nav (`390px`)
  - `docs/screenshots/01-manual-workload-editor.png` — Persistent multi-workload manual editor
  - `docs/screenshots/02-live-ai-intake.png` — Plain-English AI intake workspace
  - `docs/screenshots/03-ai-extracted-review.png` — Extracted drafts with `Explicit` / `Inferred` / `Missing` provenance badges
  - `docs/screenshots/04-results-dashboard-desktop.png` — Desktop optimization dashboard & Recharts breakdowns
  - `docs/screenshots/05-results-dashboard-mobile.png` — Responsive mobile results dashboard (`390px`)
  - `docs/screenshots/08-dynamic-og-image.png` — Generated 1200×630 `next/og` social card preview
  - `docs/screenshots/09-email-template-preview.png` — Transactional optimization report email layout (no PII or tracking pixels)
  - `docs/screenshots/06-lead-capture-and-share.png` — Threshold-aware lead capture & PII-free share controls (showing safe `503` fallback when Supabase credentials are unconfigured)
  - `docs/screenshots/07-public-report-unavailable-fallback.png` — Safe public report fallback UI when database storage is unconfigured

---

## Technology Stack

- **Implemented & Live-Verified on Production (2026-12-24):** Next.js 16 (App Router, `next/font/google` `Inter` & `JetBrains Mono`, `next/dynamic` Recharts code splitting, HTTP security headers), React 19, TypeScript (strict mode), Tailwind CSS v4, React Hook Form + `@hookform/resolvers`, Recharts, Lucide React, Zod, Vitest (`64` tests), ESLint, GitHub Actions, Vercel Deployment (`https://tokenwise-llm-cost-optimizer-kappa.vercel.app/`), Groq Structured Outputs (`openai/gpt-oss-20b`), Upstash Redis REST Lua (atomic `$5/day` spend cap, per-lead concurrency send locks, IP/recipient/global rate limits).
- **Implemented & Contract-Verified (Awaiting Supabase & Resend Runtime Keys):** `@supabase/supabase-js` (Postgres `reports` & `leads` with fail-closed RLS in `supabase/migrations/20261221_001_reports_and_leads.sql`), `resend` (transactional HTML/text email delivery), `next/og` (`1200x630` dynamic social preview images).
- **Documentation & Pending Candidate Items:** `GTM.md`, `UNIT_ECONOMICS.md`, `METRICS.md`, `DEMO_SCRIPT.md`, and `SUBMISSION_DETAILS.md` completed; `CUSTOMER_CONVERSATIONS.md` (3 real interviews), `RETRO.md` Question 5 ratings, `BUILD_LOG.md` hours, and demo video recording await candidate inputs.

---

## Quick Start

### 1. Local Installation

```bash
npm install
```

No external API keys or database credentials are required to run manual workload modeling, optimization calculations, or the interactive results dashboard locally. To enable live plain-English AI workload extraction or planned Day 4 integrations, copy `.env.example` to `.env.local` and supply server-side credentials:

```bash
cp .env.example .env.local
```

### 2. Available Commands

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start local development server at `http://localhost:3000` |
| `npm run build` | Build production bundle |
| `npm run start` | Start production server locally |
| `npm run lint` | Run ESLint checks |
| `npm run typecheck` | Run TypeScript compiler (`tsc --noEmit`) |
| `npm test` | Run automated Vitest test suite |

### 3. Environment Variables (`.env.example`)

- `NEXT_PUBLIC_APP_URL`, `APP_URL` — Canonical URL (`http://localhost:3000` locally)
- `GROQ_API_KEY`, `GROQ_MODEL` — *(Server-only)* Plain-English workload extraction (`openai/gpt-oss-20b`)
- `LLM_DAILY_SPEND_CAP_USD`, `LLM_IP_RPM_LIMIT`, `LLM_MAX_CONCURRENT_REQUESTS` — *(Server-only)* Daily hard spend cap (`5.00`), IP rate limit, and concurrency guard
- `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` — *(Server-only)* Shared atomic rate limit & microdollar budget reservation
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` — *(Server-only)* PostgreSQL persistence (`reports` and `leads`)
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL` — *(Server-only)* Transactional report email delivery

See [docs/INTEGRATION_SETUP.md](./docs/INTEGRATION_SETUP.md) for Supabase SQL migration, RLS policies, and Resend sender-domain setup steps.

### 4. Deployment Approach & Production Mobile Lighthouse Scores

Deployed live on **Vercel** from the `main` branch (`https://tokenwise-llm-cost-optimizer-kappa.vercel.app/`) with server-only credentials configured in Vercel Project Settings.

**Actual Mobile Lighthouse Audits (2026-12-23, `docs/lighthouse/`):**

| Page | Performance | Accessibility | Best Practices | SEO | LCP / CLS / TBT |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `/` (Landing) | **100** | **96** | **100** | **100** | `1.1 s` / `0` / `10 ms` |
| `/optimizer` | **100** | **100** | **100** | **100** | `0.9 s` / `0` / `10 ms` |
| `/report/sampleReport1234` | **100** | **100** | **100** | **60** *(intentional `noindex`)* | `0.9 s` / `0` / `0 ms` |

---

## Decisions (Initial Architectural Trade-offs)

1. **Deterministic Cost Engine Separated from AI Intake:** Using an LLM exclusively for plain-English-to-JSON extraction (Day 3) and keeping all pricing math and model recommendations in pure TypeScript eliminates hallucinated rates and double-counted discounts, at the cost of maintaining a curated pricing catalog (`PRICING_SOURCES.md`).
2. **Typed Static Pricing Catalog as Single Source of Truth:** Storing verified provider rates in a Zod-validated TypeScript catalog (`src/lib/pricing/catalog.ts`) ensures build-time type safety and sub-millisecond calculations without external API dependencies, requiring manual updates when providers revise prices.
3. **Explicit Exclusion of Unverified / Enterprise-Only Entries:** Where providers show ambiguity (DeepSeek offering 2 active models instead of 3; Groq moving Meta Llama models to Enterprise/Contact Sales), we exclude unverified/custom rates from automated math rather than guessing prices, sacrificing breadth for defensible accuracy.
4. **Atomic Redis Budget Reservation Over In-Memory Counters:** Implementing an atomic Redis Lua microdollar reservation (`src/lib/ai/budget-guard.ts`) prevents concurrent serverless requests from exceeding the $5/day LLM spending cap and fails closed (`503`) if shared Redis credentials are missing.
5. **No-Login Public Report Split (`reports` vs `leads`):** Separating anonymous workload snapshots (`public.reports`) from optional lead PII (`public.leads`) via strict RLS (`supabase/migrations/20261221_001_reports_and_leads.sql`) allows shareable `/report/[id]` URLs without exposing emails or company names, adding a small relational join for internal follow-ups.

---

## Project Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) — System diagram, data flow, budget cap design, and 10k/day scaling plan
- [PRICING_SOURCES.md](./PRICING_SOURCES.md) — Verified official provider rate cards and limitations
- [MODEL_TIERS.md](./MODEL_TIERS.md) — Task-specific model quality tiers and benchmark citations
- [LANDING_COPY.md](./LANDING_COPY.md) — Landing page copy and FAQ specification
- [PROMPTS.md](./PROMPTS.md) — Plain-English extraction system prompt, strict JSON schema, and budget cap design
- [TESTS.md](./TESTS.md) — Complete test inventory (64 automated tests) and execution guide
- [GTM.md](./GTM.md) — Concrete go-to-market plan (455 words)
- [UNIT_ECONOMICS.md](./UNIT_ECONOMICS.md) — LTV, CAC, funnel math, and $1M ARR path (570 words)
- [METRICS.md](./METRICS.md) — North Star metric, 3 drivers, instrumentation, and pivot threshold (353 words)
- [CUSTOMER_CONVERSATIONS.md](./CUSTOMER_CONVERSATIONS.md) — Discovery interview records *(pending real user interviews)*
- [RETRO.md](./RETRO.md) — Engineering retrospective *(personal self-ratings pending confirmation)*
- [DEMO_SCRIPT.md](./DEMO_SCRIPT.md) — 2m 30s walkthrough script *(recording pending)*
- [SUBMISSION_DETAILS.md](./SUBMISSION_DETAILS.md) — Copy-ready Google Form submission answers & blocker ledger
- [docs/INTEGRATION_SETUP.md](./docs/INTEGRATION_SETUP.md) — Supabase SQL migrations, RLS, Resend domain & rate-limit setup guide
- [BUILD_LOG.md](./BUILD_LOG.md) — Daily engineering log (exact 6-day rubric format)
- [DEVLOG.md](./DEVLOG.md) — Chronological engineering decisions, fixes, and commit ledger
- [docs/REQUIREMENTS.md](./docs/REQUIREMENTS.md) — Official assignment requirements & Day 1–6 tracker
- [docs/CUSTOMER_INTERVIEW_GUIDE.md](./docs/CUSTOMER_INTERVIEW_GUIDE.md) — Neutral discovery interview guide
