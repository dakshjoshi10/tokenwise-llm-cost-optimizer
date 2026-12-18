# TokenWise — By Meterline

[![CI](https://github.com/dakshjoshi10/tokenwise-llm-cost-optimizer/actions/workflows/ci.yml/badge.svg)](https://github.com/dakshjoshi10/tokenwise-llm-cost-optimizer/actions/workflows/ci.yml)

TokenWise is a free LLM Cost Optimization and Intelligence Platform built for developers, engineering leads, and startup founders running production AI workloads. Visitors describe their current models, monthly volumes, and quality requirements to uncover defensible cost savings across model downgrades, prompt caching, batch processing, intelligent routing, and Meterline's committed-use API capacity—with no login or API keys required.

> **Current Status:** Day 1 Foundation published (18 December 2026). Landing page, `/optimizer` foundation page, verified 6-provider pricing catalog (`OpenAI`, `Anthropic`, `Google Gemini`, `Mistral`, `DeepSeek`, `Groq` + `Together AI`), quality-tier methodology, system architecture, and green GitHub Actions CI (`ci.yml`) are in place. Multi-line workload form, deterministic cost engine, plain-English intake, lead persistence, and shareable public reports are scheduled for Days 2–5.

---

## Repository, Deployed URL & Demo

- **GitHub Repository:** https://github.com/dakshjoshi10/tokenwise-llm-cost-optimizer
- **Live Deployed URL:** *Pending Day 6 deployment to Vercel (not yet deployed).*
- **Demo Video:** *Reserved for Day 6 walkthrough recording.*
- **Screenshots:** *Reserved for Days 3–6 once the full optimizer and results dashboard are implemented.*

---

## Technology Stack

- **Implemented (Day 1):** Next.js 16 (App Router), React 19, TypeScript (strict mode), Tailwind CSS v4, Lucide React, Zod, Vitest, ESLint, GitHub Actions.
- **Planned (Days 2–5):** React Hook Form (workload form), Recharts (lever savings chart), Groq (plain-English intake extraction), Supabase PostgreSQL (report & lead persistence), Resend (transactional email), Upstash Redis (per-IP rate limiting & atomic $5/day LLM spend cap), Playwright (E2E tests), Vercel (deployment).

---

## Quick Start

### 1. Local Installation

```bash
npm install
```

No external API keys or database credentials are required to run Day 1 functionality locally. When integrating server-side services in Days 2–4, copy `.env.example` to `.env.local` and populate the required server-side secrets:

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
- `GROQ_API_KEY` — *(Planned Day 3, server-only)* Plain-English workload extraction
- `LLM_DAILY_SPEND_CAP_USD` — *(Planned Day 3, server-only)* Daily hard LLM spending limit (`5.00`)
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` — *(Planned Day 4, server-only)* Persistent storage
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL` — *(Planned Day 4, server-only)* Transactional report email
- `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` — *(Planned Day 4, server-only)* Atomic rate limit & budget reservation

### 4. Planned Deployment Approach

The application is designed for zero-configuration deployment on **Vercel** from the `main` branch after GitHub Actions CI (`lint`, `typecheck`, `test`, `build`) passes, with server-only environment variables configured in Vercel Project Settings.

---

## Decisions (Initial Architectural Trade-offs)

1. **Deterministic Cost Engine Separated from AI Intake:** Using an LLM exclusively for plain-English-to-JSON extraction (Day 3) and keeping all pricing math and model recommendations in pure TypeScript eliminates hallucinated rates and double-counted discounts, at the cost of maintaining a curated pricing catalog (`PRICING_SOURCES.md`).
2. **Typed Static Pricing Catalog as Single Source of Truth:** Storing verified provider rates in a Zod-validated TypeScript catalog (`src/lib/pricing/catalog.ts`) ensures build-time type safety and sub-millisecond calculations without external API dependencies, requiring manual updates when providers revise prices.
3. **Explicit Exclusion of Unverified / Enterprise-Only Entries:** Where providers show ambiguity (DeepSeek offering 2 active models instead of 3; Groq moving Meta Llama models to Enterprise/Contact Sales), we exclude unverified/custom rates from automated math rather than guessing prices, sacrificing breadth for defensible accuracy.
4. **Atomic Redis Budget Reservation Planned Over In-Memory Counters:** Designing an atomic Redis Lua microdollar reservation (`ARCHITECTURE.md`) prevents concurrent serverless requests from exceeding the $5/day LLM spending cap, accepting an external Redis dependency in Day 4 instead of a fragile per-instance variable.
5. **No-Login Public Report Split (`reports` vs `leads`):** Separating anonymous workload snapshots from optional lead PII in the planned schema allows shareable `/report/[id]` URLs without exposing emails or company names, adding a small relational join for internal follow-ups.

---

## Project Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) — System diagram, data flow, budget cap design, and 10k/day scaling plan
- [PRICING_SOURCES.md](./PRICING_SOURCES.md) — Verified official provider rate cards and limitations
- [MODEL_TIERS.md](./MODEL_TIERS.md) — Task-specific model quality tiers and benchmark citations
- [LANDING_COPY.md](./LANDING_COPY.md) — Landing page copy and FAQ specification
- [BUILD_LOG.md](./BUILD_LOG.md) — Daily engineering log
- [docs/REQUIREMENTS.md](./docs/REQUIREMENTS.md) — Official assignment requirements & Day 1–6 tracker
- [docs/CUSTOMER_INTERVIEW_GUIDE.md](./docs/CUSTOMER_INTERVIEW_GUIDE.md) — Neutral discovery interview guide
