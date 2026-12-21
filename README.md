# TokenWise — By Meterline

[![CI](https://github.com/dakshjoshi10/tokenwise-llm-cost-optimizer/actions/workflows/ci.yml/badge.svg)](https://github.com/dakshjoshi10/tokenwise-llm-cost-optimizer/actions/workflows/ci.yml)

TokenWise is a free LLM Cost Optimization and Intelligence Platform built for developers, engineering leads, and startup founders running production AI workloads. Visitors describe their current models, monthly volumes, and quality requirements to uncover defensible cost savings across model downgrades, prompt caching, batch processing, intelligent routing, and Meterline's committed-use API capacity—with no login or API keys required.

> **Current Status:** Day 4 Technical Scope & Live Security Audit Completed (21 December 2026; MVP Features 1–6 implemented locally). Features 1–4 (landing page `/`, `/optimizer`, deterministic 5-lever cost engine, live Groq `openai/gpt-oss-20b` + Upstash Redis intake, Recharts results dashboard) and multi-endpoint Upstash Redis abuse guards are live verified. Features 5–6 (Supabase schema & RLS migrations, `POST /api/reports`, `POST /api/leads`, Resend transactional HTML/text email + retries, PII-stripped `/report/[id]`, dynamic `next/og` `/report/[id]/opengraph-image`, and **61 passing automated tests**) are implemented and verified with fail-closed `503` checks, awaiting Supabase & Resend credentials in `.env.local` for live DB/email smoke tests. Entrepreneurial docs and Vercel production deployment remain scheduled for Days 5–6.

---

## Repository, Deployed URL & Demo

- **GitHub Repository:** https://github.com/dakshjoshi10/tokenwise-llm-cost-optimizer
- **Live Deployed URL:** *Pending Day 6 deployment to Vercel (not yet deployed).*
- **Demo Video:** *Reserved for Day 6 walkthrough recording.*
- **Screenshots (`docs/screenshots/`):**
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

- **Implemented & Live-Verified (Days 1–4):** Next.js 16 (App Router), React 19, TypeScript (strict mode), Tailwind CSS v4, React Hook Form + `@hookform/resolvers`, Recharts, Lucide React, Zod, Vitest (`61` tests), ESLint, GitHub Actions, Groq Structured Outputs (`openai/gpt-oss-20b`), Upstash Redis REST Lua (atomic `$5/day` spend cap, per-lead concurrency send locks, IP/recipient/global rate limits).
- **Implemented Awaiting Live Credentials (Day 4):** `@supabase/supabase-js` (Postgres `reports` & `leads` with RLS), `resend` (transactional HTML/text email delivery), `next/og` (`1200x630` dynamic social preview images).
- **Planned (Days 5–6):** Vercel production deployment, real customer discovery interviews (`CUSTOMER_CONVERSATIONS.md`), `GTM.md`, `UNIT_ECONOMICS.md`, `METRICS.md`, `RETRO.md`.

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

### 4. Deployment Approach

The application is designed for zero-configuration deployment on **Vercel** from the `main` branch after GitHub Actions CI (`lint`, `typecheck`, `test`, `build`) passes, with server-only environment variables configured in Vercel Project Settings.

---

## Decisions (Initial Architectural Trade-offs)

1. **Deterministic Cost Engine Separated from AI Intake:** Using an LLM exclusively for plain-English-to-JSON extraction (Day 3) and keeping all pricing math and model recommendations in pure TypeScript eliminates hallucinated rates and double-counted discounts, at the cost of maintaining a curated pricing catalog (`PRICING_SOURCES.md`).
2. **Typed Static Pricing Catalog as Single Source of Truth:** Storing verified provider rates in a Zod-validated TypeScript catalog (`src/lib/pricing/catalog.ts`) ensures build-time type safety and sub-millisecond calculations without external API dependencies, requiring manual updates when providers revise prices.
3. **Explicit Exclusion of Unverified / Enterprise-Only Entries:** Where providers show ambiguity (DeepSeek offering 2 active models instead of 3; Groq moving Meta Llama models to Enterprise/Contact Sales), we exclude unverified/custom rates from automated math rather than guessing prices, sacrificing breadth for defensible accuracy.
4. **Atomic Redis Budget Reservation Over In-Memory Counters:** Implementing an atomic Redis Lua microdollar reservation (`src/lib/ai/budget-guard.ts`) prevents concurrent serverless requests from exceeding the $5/day LLM spending cap and fails closed (`503`) if shared Redis credentials are missing.
5. **No-Login Public Report Split (`reports` vs `leads`):** Separating anonymous workload snapshots from optional lead PII in the planned schema allows shareable `/report/[id]` URLs without exposing emails or company names, adding a small relational join for internal follow-ups.

---

## Project Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) — System diagram, data flow, budget cap design, and 10k/day scaling plan
- [PRICING_SOURCES.md](./PRICING_SOURCES.md) — Verified official provider rate cards and limitations
- [MODEL_TIERS.md](./MODEL_TIERS.md) — Task-specific model quality tiers and benchmark citations
- [LANDING_COPY.md](./LANDING_COPY.md) — Landing page copy and FAQ specification
- [PROMPTS.md](./PROMPTS.md) — Plain-English extraction system prompt, strict JSON schema, and budget cap design
- [TESTS.md](./TESTS.md) — Complete test inventory (61 automated tests) and execution guide
- [docs/INTEGRATION_SETUP.md](./docs/INTEGRATION_SETUP.md) — Supabase SQL migrations, RLS, Resend domain & rate-limit setup guide
- [BUILD_LOG.md](./BUILD_LOG.md) — Daily engineering log
- [docs/REQUIREMENTS.md](./docs/REQUIREMENTS.md) — Official assignment requirements & Day 1–6 tracker
- [docs/CUSTOMER_INTERVIEW_GUIDE.md](./docs/CUSTOMER_INTERVIEW_GUIDE.md) — Neutral discovery interview guide
