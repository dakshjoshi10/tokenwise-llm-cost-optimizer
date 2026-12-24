# TokenWise by Meterline — Engineering Development Log (`DEVLOG.md`)

**Repository:** https://github.com/dakshjoshi10/tokenwise-llm-cost-optimizer  
**Production URL:** https://tokenwise-llm-cost-optimizer-kappa.vercel.app/  
**Development Window:** 18 December 2026 – 24 December 2026 (6 distinct Git commit days across 34 commits)  
**Companion Daily Reflection Log:** See [BUILD_LOG.md](./BUILD_LOG.md) for the exact assignment daily log format (`Day 1`–`Day 6`).

---

## Chronological Architecture & Engineering Log

### 2026-12-18 — Foundation, Official Pricing Verification & Landing Page (`e22e42c` – `2665c73`)
- **Decisions & Trade-offs:** Initialized Next.js 16 App Router with strict TypeScript (`noUncheckedIndexedAccess`), Tailwind CSS v4, ESLint, Vitest, and GitHub Actions CI (`.github/workflows/ci.yml`). Separated verified provider rates (`src/lib/pricing/catalog.ts`, `PRICING_SOURCES.md`) from quality placements (`MODEL_TIERS.md`).
- **Research Fixes Applied:** Audited live provider docs on 2026-12-18: excluded deprecated `mistral-large-2512` and `codestral-2508` in favor of `mistral-large-4-0`; recorded Groq's 2-model self-serve GA limit (`gpt-oss-120b`, `gpt-oss-20b`) and non-stacking Batch rule; added Together AI (`Kimi-K3.1-Pro`, `Muse-Glimmer-30B`, `GLM-5.3-Flash`, 0% text Batch discount) for complete 3-tier open-weight coverage; resolved DeepSeek's 2-model coverage explicitly.
- **Verification:** Reconciled single-source illustrative hero preview (`$1,620 -> $252.50 -> $202.00`), fixed 320px/390px CSS Grid overflow, passed `9` unit tests, published public GitHub repository, and confirmed green GitHub Actions CI.

### 2026-12-19 — Scheduled Pause
- Zero engineering commits performed on 2026-12-19 (honestly logged as `Hours worked: 0` in `BUILD_LOG.md`).

### 2026-12-20 — Multi-Workload Input, Deterministic Engine, Live Groq Intake & Results Dashboard (`bcfd030` – `2215593`)
- **Core Implementation:** Built strict Zod workload schemas (`src/lib/validation/workload.ts`), versioned `localStorage` persistence (`src/lib/storage/workloads.ts`), standalone pure TypeScript deterministic engine (`src/lib/optimization/`: model selection -> caching -> batch -> routing -> optional 20% Meterline committed capacity with zero double-counting), Recharts results dashboard, and exact threshold CTA tiers (`>$1k`, `$50–$1k`, `<$50`, `$0`).
- **AI Intake & Budget Guardrails:** Implemented `POST /api/intake` (`openai/gpt-oss-20b`, `reasoning_effort: low`, explicit/inferred/missing provenance UI before calculation, full manual fallback) backed by Upstash Redis REST Lua microdollar enforcement (`HARD_DAILY_SPEND_CAP_USD = 5.0`), IP RPM caps, and concurrency leases.
- **Live Integration Fixes:** Resolved Groq reasoning-token truncation and `strict: true` schema rejections; restricted automated downgrades and routing strictly to `[B]` benchmark-verified models; resolved mobile CSS Grid Recharts container overflow (`min-w-0`); verified live Groq (`745–985ms`) and live Upstash Redis concurrency/exhaustion checks (`42` passing tests).

### 2026-12-21 — Supabase Persistence, Resend Email, Privacy Sanitization & Security Audit (`0390423` – `f85f1e7`)
- **Persistence & Email Design:** Authored `supabase/migrations/20261221_001_reports_and_leads.sql` isolating public `reports` (cryptographic `public_id`, immutable snapshots, fail-closed RLS `REVOKE ALL FROM anon, authenticated`) from private `leads` (`UNIQUE (report_id, email, requested_action)`). Implemented `POST /api/reports`, `POST /api/leads`, strict allowlist sanitizer (`src/lib/reports/sanitize.ts`), `next/og` `1200x630` image route (`/report/[id]/opengraph-image`), and Resend HTML/plain-text email delivery.
- **Audit Defects Caught & Hardened:** Fixed silent HTML `<select>` `""` validation rejection (`LeadFormSchema`), fixed Satori `@vercel/og` multi-child expression errors in `og-card.tsx` (verified via real PNG bytes), replaced unsafe unconditional delete with `deleteReportIfOrphaned` cascade protection, added Postgres `23505` race recovery, added per-lead Redis send lock (`tokenwise:lock:email:<leadId>`), and added per-recipient (`3/hr`) + global daily (`80/UTC day`) email limits verified live against Upstash Redis (`61` passing tests).

### 2026-12-22 — Design System Polish, Security Headers & Founder Strategy Docs (`8e1f2c2` – `1252e51`)
- **Polish & Performance:** Configured `Inter` and `JetBrains_Mono` (`next/font/google`), `tabular-nums`, mobile navigation drawer, keyboard-accessible `InfoHint` tooltips, async `next/dynamic` Recharts code-splitting, and HTTP security headers (`next.config.ts`). Verified `0px` overflow across 7 viewports (`320px–1920px`).
- **Entrepreneurial Docs:** Authored `GTM.md` (`455` words), `UNIT_ECONOMICS.md` (`570` words), and `METRICS.md` (`353` words), plus structured templates requiring genuine candidate interviews/ratings (`CUSTOMER_CONVERSATIONS.md`, `RETRO.md`, `DEMO_SCRIPT.md`) (`63` passing tests).

### 2026-12-23 — Live Vercel Production Verification & Mobile Lighthouse (`d6a6be1` – `a2c7acd`)
- **Production Upgrades:** Audited live Vercel deployment, removed stale Day 1 `"planned"` statements across `landing.ts`, `MethodologySection.tsx`, `FinalCtaSection.tsx`, and `LANDING_COPY.md`; re-verified `HTTP 200` on all 7 official provider pricing pages; built interactive deterministic 4-scenario explorer (`InteractiveScenarioDemo.tsx` -> `/optimizer?preset=`) and inline `Est. baseline` card estimator (`64` passing tests).
- **Lighthouse & A11y Fix:** Audited live Vercel pages with Mobile Lighthouse (`/` Perf `100` / A11y `96` / BP `100` / SEO `100`; `/optimizer` Perf `100` / A11y `100` / BP `100` / SEO `100`; `/report/sampleReport1234` Perf `100` / A11y `100` / BP `100`), fixed `Step 01–03` label contrast and brand link label, and stored unmodified reports under `docs/lighthouse/`.

### 2026-12-24 — Final Release Packaging & Verification (`30cb018`+)
- Finalized `README.md`, `ARCHITECTURE.md`, `DEVLOG.md`, `SUBMISSION_DETAILS.md`, and clean external submission package (`Daksh_Joshi_TokenWise_Credex_Final.zip`).
- Verified unauthenticated public access on GitHub and Vercel (`HTTP 200`), zero dependency vulnerabilities (`npm audit --audit-level=low`), clean `lint`/`typecheck`/`64` Vitest tests/`build`, and explicit reporting of remaining external credential blockers (`SUPABASE_*`, `RESEND_*`, `APP_URL` on Vercel) and candidate deliverables (`CUSTOMER_CONVERSATIONS.md`, `RETRO.md` Question 5, `BUILD_LOG.md` hours, and demo video).
