# TokenWise — By Meterline

[![CI](https://github.com/dakshjoshi10/tokenwise-llm-cost-optimizer/actions/workflows/ci.yml/badge.svg)](https://github.com/dakshjoshi10/tokenwise-llm-cost-optimizer/actions/workflows/ci.yml)

TokenWise is a free LLM Cost Optimization and Intelligence Platform built for developers, engineering leads, and startup founders running production AI workloads. Visitors describe their current models, monthly volumes, and quality requirements to uncover defensible cost savings across model downgrades, prompt caching, batch processing, intelligent routing, and Meterline's committed-use API capacity—with no login or API keys required.

> **Current Status:** Day 6 Production Audit & UI Refinement Completed (23 December 2026). Deployed live at **https://tokenwise-llm-cost-optimizer-kappa.vercel.app/** with Groq (`openai/gpt-oss-20b`) + Upstash Redis live-verified, Midnight Navy & Teal visual identity, interactive deterministic workload demo, live inline baseline estimator, `64` passing Vitest checks, `5` distinct Git development dates (`Dec 18, 20, 21, 22, 23`), and all mandatory founder docs (`GTM.md`, `UNIT_ECONOMICS.md`, `METRICS.md`). Supabase, Resend, 3 genuine customer interviews (`CUSTOMER_CONVERSATIONS.md`), final retrospective self-ratings, and demo video remain pending external service keys / developer completion before tomorrow's submission deadline.

---

## Repository, Deployed URL & Demo

- **GitHub Repository:** https://github.com/dakshjoshi10/tokenwise-llm-cost-optimizer
- **Live Deployed URL:** https://tokenwise-llm-cost-optimizer-kappa.vercel.app/
- **Demo Video:** *Reserved for Day 6 walkthrough recording.*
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

- **Implemented & Live-Verified (Days 1–6):** Next.js 16 (App Router, `next/font/google` `Inter` & `JetBrains Mono`, `next/dynamic` Recharts code splitting, HTTP security headers), React 19, TypeScript (strict mode), Tailwind CSS v4, React Hook Form + `@hookform/resolvers`, Recharts, Lucide React, Zod, Vitest (`64` tests), ESLint, GitHub Actions, Vercel Deployment, Groq Structured Outputs (`openai/gpt-oss-20b`), Upstash Redis REST Lua (atomic `$5/day` spend cap, per-lead concurrency send locks, IP/recipient/global rate limits).
- **Implemented Awaiting Live Credentials (Days 4–5):** `@supabase/supabase-js` (Postgres `reports` & `leads` with RLS), `resend` (transactional HTML/text email delivery), `next/og` (`1200x630` dynamic social preview images).
- **Entrepreneurial Docs & Pending Items:** `GTM.md`, `UNIT_ECONOMICS.md`, `METRICS.md`, `DEMO_SCRIPT.md`, plus `CUSTOMER_CONVERSATIONS.md` (awaiting 3 real interviews), `RETRO.md` (awaiting developer ratings), and Vercel production deployment + Mobile Lighthouse audit.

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
5. **No-Login Public Report Split (`reports` vs `leads`):** Separating anonymous workload snapshots from optional lead PII in the planned schema allows shareable `/report/[id]` URLs without exposing emails or company names, adding a small relational join for internal follow-ups.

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
- [DEMO_SCRIPT.md](./DEMO_SCRIPT.md) — 2m 30s walkthrough script *(recording pending Vercel deploy)*
- [docs/INTEGRATION_SETUP.md](./docs/INTEGRATION_SETUP.md) — Supabase SQL migrations, RLS, Resend domain & rate-limit setup guide
- [BUILD_LOG.md](./BUILD_LOG.md) — Daily engineering log
- [docs/REQUIREMENTS.md](./docs/REQUIREMENTS.md) — Official assignment requirements & Day 1–6 tracker
- [docs/CUSTOMER_INTERVIEW_GUIDE.md](./docs/CUSTOMER_INTERVIEW_GUIDE.md) — Neutral discovery interview guide
