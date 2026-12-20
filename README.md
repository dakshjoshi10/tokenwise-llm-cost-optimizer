# TokenWise — By Meterline

[![CI](https://github.com/dakshjoshi10/tokenwise-llm-cost-optimizer/actions/workflows/ci.yml/badge.svg)](https://github.com/dakshjoshi10/tokenwise-llm-cost-optimizer/actions/workflows/ci.yml)

TokenWise is a free LLM Cost Optimization and Intelligence Platform built for developers, engineering leads, and startup founders running production AI workloads. Visitors describe their current models, monthly volumes, and quality requirements to uncover defensible cost savings across model downgrades, prompt caching, batch processing, intelligent routing, and Meterline's committed-use API capacity—with no login or API keys required.

> **Current Status:** Day 2–3 Scope Closed (20 December 2026; MVP Features 1–4 verified end-to-end). Landing page (`/`), persistent multi-workload optimizer (`/optimizer`), deterministic 5-lever optimization engine (`src/lib/optimization/`), live end-to-end plain-English AI intake (`POST /api/intake` verified live against Groq `openai/gpt-oss-20b` + Upstash Redis atomic Lua `$5/day` spend cap & IP rate limit), interactive Recharts results dashboard, `PROMPTS.md`, `TESTS.md`, submission screenshots (`docs/screenshots/`), and **42 passing automated tests** are in place. Features 5–6 (Supabase persistence, Resend email, public `/report/[id]`, `next/og`), entrepreneurial docs, and Vercel production deployment remain scheduled for upcoming development days.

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

---

## Technology Stack

- **Implemented & Verified (Days 1–3):** Next.js 16 (App Router), React 19, TypeScript (strict mode), Tailwind CSS v4, React Hook Form + `@hookform/resolvers`, Recharts, Lucide React, Zod, Vitest (`42` tests), ESLint, GitHub Actions, Groq Structured Outputs (`openai/gpt-oss-20b`), Upstash Redis REST Lua (atomic daily `$5` budget cap, IP rate limiting, concurrency lease).
- **Planned (Days 4–6):** Supabase PostgreSQL (report & lead persistence), Resend (transactional email), public shareable `/report/[id]` + `next/og` images, Vercel production deployment.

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

- `NEXT_PUBLIC_APP_URL` — Public base URL (default `http://localhost:3000`)
- `GROQ_API_KEY`, `GROQ_MODEL` — *(Server-only)* Plain-English workload extraction (`openai/gpt-oss-20b`)
- `LLM_DAILY_SPEND_CAP_USD`, `LLM_IP_RPM_LIMIT`, `LLM_MAX_CONCURRENT_REQUESTS` — *(Server-only)* Daily hard spend cap (`5.00`), IP rate limit, and concurrency guard
- `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` — *(Server-only)* Shared atomic rate limit & microdollar budget reservation
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` — *(Planned Day 4, server-only)* Persistent storage
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL` — *(Planned Day 4, server-only)* Transactional report email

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
- [TESTS.md](./TESTS.md) — Complete test inventory (39 automated tests) and execution guide
- [BUILD_LOG.md](./BUILD_LOG.md) — Daily engineering log
- [docs/REQUIREMENTS.md](./docs/REQUIREMENTS.md) — Official assignment requirements & Day 1–6 tracker
- [docs/CUSTOMER_INTERVIEW_GUIDE.md](./docs/CUSTOMER_INTERVIEW_GUIDE.md) — Neutral discovery interview guide
