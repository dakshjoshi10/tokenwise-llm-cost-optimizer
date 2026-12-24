# TokenWise — Official Assignment Requirements Tracker

**Source of Truth:** `Web Dev Assignment 2026 Credex.pdf` (Round 1 | Meterline (fictional company) | Project: LLM Cost Optimizer | 6-day take-home)  
**Development Window:** 18 December 2026 – 24 December 2026, 11:59 PM IST  
**Last Updated:** 2026-12-24 (Final Submission Audit — Code Complete; External Supabase/Resend Keys & Candidate Inputs Pending)

---

## 1. Six Mandatory MVP Features

1. **Workload Input**
   - Support current models from at least 6 providers as of submission week: OpenAI, Anthropic, Google (Gemini), Mistral, DeepSeek, and hosted open-weight providers (Groq + Together AI for full 3-tier GA coverage).
   - Include flagship, mid-tier, and smallest model within each provider (documenting ambiguity where a provider offers fewer distinct tiers).
   - Multi-line workload support; per line collect: current provider & model, requests/month, average input & output tokens/request, task type (`chat`, `classification/extraction`, `summarisation`, `code generation`, `RAG/Q&A`, `agentic/multi-step`), quality requirement (`must stay frontier`, `good enough is fine`, `cheapest that works`), share of input that is a repeated prefix, share of requests that can wait up to 24 hours.
   - Form state must persist across page reloads.

2. **Plain-English Intake (Required AI Feature)**
   - Free-text input box allowing plain-English workload description.
   - LLM converts input into structured workload lines via structured/JSON output validated against a schema in code.
   - Show extracted fields for user review and editing **before** any cost is calculated; mark inferred values.
   - Graceful fallback to manual form on LLM failure, timeout, or invalid schema output; tool must work with AI turned off.
   - Full prompts and output schema documented in `PROMPTS.md`.
   - **Strict AI boundary:** This is the *only* place an LLM may be used. Cost math and recommendations must be deterministic code.

3. **Cost Engine (Deterministic)**
   - Per line calculation: current monthly cost, model downgrade, prompt caching (provider-specific real cache pricing), batch pricing (on deferrable share), routing (assumed easy-request split stated and justified), committed capacity (flat 20% off list price for Meterline, explicitly stated).
   - No double-counting across interacting levers; state lever application order and rationale.
   - Defensible recommendations backed by `MODEL_TIERS.md` and `PRICING_SOURCES.md`.

4. **Results Page**
   - Headline figures: current monthly spend, optimised monthly spend, annual savings.
   - Per-line breakdown: current model & cost -> recommended change -> savings + one-sentence reason.
   - Top 3 model options comparison per line (price, quality tier, trade-off).
   - Visualization showing each lever's contribution (downgrade, caching, batch, routing).
   - Savings > $1,000/month: surface Meterline prominently.
   - Savings < $50/month or already efficient: state honestly without inventing savings; offer "tell me when prices drop for my stack" signup.

5. **Lead Capture, Storage, and Abuse Protection**
   - Email capture with optional company name, role, and monthly LLM spend band (asked *only after* user sees results; no login required).
   - Stored in a real backend (planned: Supabase PostgreSQL).
   - Transactional email with link to report (planned: Resend).
   - Abuse protection on lead form **and** LLM endpoint: per-IP rate limiting, max input length, hard daily spend cap (<= $5/day on LLM key). Document behavior when cap is hit.

6. **Shareable Result URL**
   - Unique public URL per saved report.
   - Strip email and company name from public version; display models, volumes, and savings.
   - Dynamically generated Open Graph image showing savings figure + Twitter/X card tags.

---

## 2. Required Submission Files & Word Limits

### Engineering Files (Repo Root)
| Exact Filename | Key Requirements / Word Limits | Target Day |
| :--- | :--- | :--- |
| `README.md` | 2–3 sentence intro, 3+ screenshots, demo video link, quick start (install/run/deploy/env vars), "Decisions" section with 5 trade-offs, deployed URL | Day 1 (draft) / Day 6 (final) |
| `ARCHITECTURE.md` | Mermaid/ASCII diagram, data flow, stack justification, LLM cost/latency bounds, 10,000 reports/day scaling plan | Day 1 (initial) / Day 5 (final) |
| `BUILD_LOG.md` | 1 entry per day for all 6 days in exact required format (`## Day N — YYYY-MM-DD`, `**Hours worked:**`, `**Shipped today:**`, `**Learned:**`, `**Stuck on:**`, `**Tomorrow:**`) | Days 1–6 |
| `RETRO.md` | Answer all 5 questions, **150–400 words each** | Day 6 |
| `TESTS.md` | List every automated test (filename, coverage, how to run). **Minimum 8 tests:** >= 5 cost engine (including 1 proving no double-counting), >= 2 LLM output validation | Day 5 |
| `.github/workflows/ci.yml` | Runs lint, type-check, and tests on every push to `main`; latest commit must show green checks | Day 1 (created) / Day 6 (green on main) |
| `PRICING_SOURCES.md` | Every price in engine with official URL and check date in specified format | Day 1 (researched) / Day 2 (synced) |
| `MODEL_TIERS.md` | Quality tiers per task type, source for each placement, note on engineering judgment | Day 1 (researched) / Day 2 (synced) |
| `PROMPTS.md` | Full LLM prompts, output schema, rationale, what failed | Day 3 |

### Entrepreneurial Files (Repo Root)
| Exact Filename | Key Requirements / Word Limits | Target Day |
| :--- | :--- | :--- |
| `GTM.md` | **300–700 words.** Exact target user (title + stage), trigger moment, online hangouts, 100 users in 30 days ($0 paid budget), 1 Meterline-only channel, week-1 benchmarks | Day 5 |
| `UNIT_ECONOMICS.md` | **300–700 words.** Customer LTV (margin + contract size assumptions), CAC per GTM channel, report -> call -> customer conversion rates for profitability, path to $1M ARR in 18 months with math | Day 5 |
| `CUSTOMER_CONVERSATIONS.md` | **3 real conversations, 150–300 words each.** Name/initials, role, stage, monthly LLM spend, 3+ direct quotes, most surprising insight, product change | Days 2–5 |
| `LANDING_COPY.md` | Hero headline (<= 10 words), subheadline (<= 25 words), primary CTA, social proof block (explicitly labelled if mocked/illustrative), 5 FAQ questions incl. "Is my data stored?" and "How accurate is this?" | Day 1 |
| `METRICS.md` | **200–500 words.** North Star metric + why, 3 input metrics, first instrumentation, pivot threshold (DAU explicitly wrong) | Day 5 |

---

## 3. Technical, Engineering, Security & Quality Constraints

- **Engineering & Testing:** Minimum 8 automated tests (>= 5 cost engine tests including no-double-counting proof; >= 2 LLM output validation tests). TypeScript strongly preferred; no website builders or prebuilt dashboard templates.
- **Launch UI Hygiene (Pre-Deployment):** Remove all internal development-day banners, status badges (e.g., `"Day 1 Foundation"`, `"Day 2 (Next)"`, `"Days 3-4 (Planned)"`), and internal build roadmap cards from customer-facing routes (`/`, `/optimizer`, `/report`) before final production deployment.
- **Git History:** Commits on **at least 5 distinct calendar days** within the 6-day window (`git log --pretty=format:"%ad" --date=short | sort -u | wc -l >= 5`). Conventional Commits preferred; meaningful messages required.
- **Lighthouse Mobile Thresholds (on deployed URL):** Performance >= 85, Accessibility >= 90, Best Practices >= 90.
- **Security & LLM Spending:** No secrets in repo or client bundle (`NEXT_PUBLIC_` must never hold secrets). All LLM calls run server-side. Hard daily LLM spend cap <= **$5/day**, safe under concurrent requests. No private dependencies or closed-source libraries.
- **Customer Conversations:** Must be 3 **real** 10–15 minute interviews with people paying for LLM APIs.
- **Submission Requirements:** 1 Google Form response containing (1) Public GitHub repo URL, (2) Live deployed reachable URL, (3) All required root Markdown files and CI config.

---

## 4. Evaluation Rubric (100 Points)

| Dimension | Weight | Scoring Focus |
| :--- | :---: | :--- |
| Entrepreneurial thinking | 25 | GTM, unit economics, customer conversations, landing copy, founder metrics |
| Engineering skills | 15 | Clean git history, green CI, 8+ working tests, working deployment, accessibility |
| Thinking | 15 | Depth in `ARCHITECTURE.md`, specific `RETRO.md` answers, non-trivial Decisions |
| Programming skills | 15 | Readable code, good types and abstractions, no bugs on main path |
| AI judgment | 10 | Reliable intake with schema validation, graceful fallback, bounded cost, AI out of math |
| Cost engine quality | 10 | Financially sound, defensible math and reasoning for real LLM budget owners |
| Discipline and effort | 10 | 6 dated build-log entries, commits on 5+ days, all 6 MVP features polished |

---

## 5. Optional Bonus Features (Only After MVP Works End-to-End)

1. Live spot-check (one real prompt side-by-side current vs recommended model, tightly capped).
2. Usage import (OpenAI or Anthropic CSV upload to pre-fill form).
3. Price-change alerts (re-run saved reports and notify on savings change).
4. Embeddable `<script>` widget.
5. Launch post (blog post or X thread).

---

## 6. Automatic Rejection Conditions

- Missing Google Form items (GitHub repo URL, live reachable deployed URL, or any required root file/exact filename).
- Late submission (after 24 December 2026, 11:59 PM IST).
- Invented or fabricated customer interviews.
- Hardcoded secrets or leaked API keys in repo/client bundle.
- Submissions failing automated structural/filename checks.

---

## 7. Requirement-to-Implementation Mapping

| Requirement | Planned Implementation | Target Day | Current Status | Verification Method |
| :--- | :--- | :---: | :---: | :--- |
| Next.js App Router + TypeScript strict + Tailwind + ESLint + Vitest | Clean workspace init with strict TS, ESLint, Tailwind v4, Vitest | Day 1 | **Implemented and verified** | `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` |
| Premium SaaS landing page + `LANDING_COPY.md` | Original light-mode UI, semantic HTML, responsive layout | Day 1 | **Implemented and verified** | Headless Chrome QA (`320px–1440px`), console/overflow check, Vitest |
| Official pricing research (`PRICING_SOURCES.md` + typed catalog) | Official URLs & verified rates for 6 provider categories + Zod schema | Day 1 | **Implemented and verified** | Cross-checked live docs + Zod catalog unit tests (`4` tests) |
| Model quality research (`MODEL_TIERS.md` + `model-tiers.ts`) | Task-specific tiering matrix backed by AA v5 & provider docs | Day 1–2 | **Implemented and verified** | Direct citations + engine tier enforcement tests |
| System architecture (`ARCHITECTURE.md`), CI (`.github/workflows/ci.yml`), `PROMPTS.md`, `TESTS.md`, `SUBMISSION_DETAILS.md`, `docs/INTEGRATION_SETUP.md` | Mermaid architecture, atomic $5/day cap design, RLS & multi-tier email security docs, CI pipeline, submission answers | Days 1–6 | **Implemented and verified** | CI workflow on `main` + `TESTS.md` (`64` passing tests) |
| Customer discovery prep (`docs/CUSTOMER_INTERVIEW_GUIDE.md`) | 10–15 min neutral guide + quote capture template | Day 1 | **Implemented (prep)**; real interviews **Not implemented** | Checklist against PDF conversation requirements |
| Feature 1: Multi-line workload form + reload persistence | React Hook Form + `useWatch` + Zod + versioned `localStorage` on `/optimizer` | Day 2 | **Implemented and verified** | `tests/optimizer-page.test.tsx` + headless Chrome reload QA |
| Feature 3: Deterministic cost engine | Pure TS modules under `src/lib/optimization/` (downgrade, cache, batch, routing on `[B]` models, 20% Meterline, non-double-counting) | Day 2 | **Implemented and verified** | `16` deterministic unit tests in `tests/cost-engine.test.ts` |
| Feature 2: Plain-English AI intake + fallback + `PROMPTS.md` | `POST /api/intake` (`openai/gpt-oss-20b`, `reasoning_effort: low`, `strict: false` + Zod normalization + manual fallback) | Day 3 | **Implemented and verified live** | End-to-end Chrome + Groq + Upstash Redis QA (`1,411ms`) + `15` unit tests (`tests/ai-intake.test.ts`) |
| Feature 4: Results page + charts + threshold messaging | Recharts horizontal charts, top-3 model options, optional Meterline toggle, `$0` / `$49.99` / `$50` / `$1k` / `>$1k` CTAs | Days 3–4 | **Implemented and verified** | Threshold unit tests + `320px–1440px` Chrome QA & `docs/screenshots/` |
| Feature 5: Lead capture, Supabase, Resend, Upstash abuse guard | SQL migration + RLS (`supabase/migrations/`), `POST /api/reports`, `POST /api/leads`, Resend HTML/text email + retry, Redis IP/recipient/global caps & send locks | Day 4 | **Implemented & unit/Redis-verified; awaiting live Supabase & Resend credentials** | Live Upstash concurrency/RL checks; fail-closed `503` without DB creds; `19` unit/UI/security tests |
| Feature 6: Shareable public report URL + dynamic OG image | `/report/[id]`, allowlist sanitizer (`Workload N — <Task>`), `next/og` `1200x630` PNG, `generateMetadata` + Twitter summary cards | Day 4 | **Implemented and unit-tested; awaiting live Supabase credentials** | Live `1200x630` PNG verification (`ImageResponse`) + privacy/metadata tests |
| Entrepreneurial docs (`GTM.md`, `UNIT_ECONOMICS.md`, `METRICS.md`) | Exact word-count founder deliverables (`455`, `570`, `353` words) | Day 5 | **Implemented and word-count verified** | Word count verified against PDF bounds (`300–700`, `300–700`, `200–500`) |
| Customer conversations (`CUSTOMER_CONVERSATIONS.md`) & retro (`RETRO.md`) | Interview template + technical bug/reversal/AI retro (`1–10` ratings & live calls pending) | Days 2–5 | **Template/draft implemented; user input pending** | Awaits 3 real interviews + developer ratings |
| Vercel deploy (`https://tokenwise-llm-cost-optimizer-kappa.vercel.app/`) & Mobile Lighthouse >= 85/90/90 | Live HTTPS URL verified E2E (`/` + `/optimizer` + Groq + `/report/[id]` fallback) & actual Mobile Lighthouse (`100` Perf, `96–100` A11y, `100` BP, `0` CLS) | Day 6 | **Production verified** *(Supabase/Resend env vars + demo video still pending)* | `docs/lighthouse/*.report.json`, `docs/screenshots/`, live browser E2E, `gh run` on `main` |
