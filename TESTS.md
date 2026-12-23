# TokenWise — Automated Test Suite & Verification Guide

**Last Updated:** 2026-12-23  
**Framework:** Vitest v5.1.2 (`jsdom` + `@testing-library/react`)  
**Total Automated Coverage:** 9 test files · 64 passing tests (exceeds the assignment minimum of 8 tests: >= 5 cost engine + >= 2 LLM output validation)

---

## How to Run Tests Locally

```bash
# Run full suite once (matches CI)
npm test

# Watch mode during development
npm run test:watch

# Full engineering gate (lint + strict TypeScript + tests + Next.js production build)
npm run lint && npm run typecheck && npm test && npm run build
```

All tests execute deterministically without spending external LLM credits (`api.groq.com` and Upstash Redis calls are isolated behind injectable mocks in `tests/ai-intake.test.ts`).

---

## Test Inventory & Coverage

### 1. `tests/cost-engine.test.ts` (16 tests — Feature 3: Deterministic Cost Engine)
Verifies pure calculation modules under `src/lib/optimization/` against hand-verified arithmetic from `src/lib/pricing/catalog.ts`:
1. Baseline input & output monthly token arithmetic (`gpt-6.2-sol`).
2. Monthly/annual reconciliation (`annual === monthly * 12`) and exact lever-sum reconciliation.
3. Quality-tier enforcement (`must_stay_frontier` blocks Tier 2/3; `agentic_multistep` excludes sub-AA-25 budget models).
4. Context-window compatibility filtering (excludes 131k Groq and 256k Mistral Small/Ministral models on 280k-token workloads).
5. Unsupported caching (`ministral-3-3b-25-12`) and below-threshold prefix (`500 < 1,024` tokens on `gpt-6.3-astra`) produce `$0` caching savings.
6. Explicit cache-write surcharge vs. cached-read net valuation (`claude-haiku-5-5` 5m `$0.125` write vs. `$0.01` read at 75% hit rate).
7. Batch discounts apply strictly to batch-eligible request percentage (`40%` batch slice * `50%` off = `20%`).
8. Unsupported batch (`deepseek-flash`) and `0%`-discount batch (`zai-org/GLM-5.3-Flash`) contribute `$0` batch savings.
9. Intelligent routing applies only under `"good_enough"`, routes strictly to benchmark-verified `[B]` Tier 3 targets, and sets routing savings to `$0` on `"cheapest_that_works"`.
10. Optional Meterline `20%` discount applies strictly to remaining optimized spend, never pre-optimization baseline.
11. **Double-counting prevention** across both stacking (`gpt-6.3-astra` cache-then-batch multiplicative spend) and non-stacking (`openai/gpt-oss-20b` mutually exclusive real-time cache vs. batch slice) scenarios.
12. Multi-workload aggregate reconciliation across every individual lever and total.
13. Rejection of negative/NaN volumes, excluded preview models (`mistral-5-flash`), mismatched provider/model pairs, and empty lists.
14. Already-efficient zero-savings handling and threshold classifications (`high_savings`, `standard_savings`, `low_savings`, `already_efficient`).
15. Long-context band step-ups (OpenAI `>272k` input 2x/1.5x; Claude Haiku `>100k` input 5x).
16. Exclusion of unscored `[D]` provisional models from automated primary switches and routing targets.

### 2. `tests/ai-intake.test.ts` (15 tests — Feature 2: AI Intake Validation & Atomic Budget Safeguards)
Tests `handleIntakePost`, `handleIntakeStatus`, `budget-guard.ts`, and `intake-schema.ts` with deterministic atomic Redis test doubles and mocked Groq HTTP responses:
1. Valid multi-workload extraction preserving explicit/inferred/missing provenance and post-call usage reconciliation.
2. Malformed JSON response returns `422 MALFORMED_AI_JSON`.
3. Missing required schema fields return `422 INVALID_AI_SCHEMA`.
4. Hallucinated or excluded model IDs (`gpt-99-imaginary`) are stripped safely (`modelId: null`, `provenance.modelId: "missing"`).
5. Negative counts and >100% percentages rejected via strict Zod validation.
6. `AbortError` 8s provider timeout returns `504 PROVIDER_TIMEOUT` and **retains** the conservative budget reservation.
7. Upstream provider HTTP 500 returns `502 PROVIDER_ERROR` cleanly for manual fallback.
8. Missing `GROQ_API_KEY` or Upstash Redis credentials fails closed with `503 AI_SERVICE_UNAVAILABLE` and `aiEnabled: false`.
9. Hard `$5.00/day` cap clamps oversized env config and blocks exhausted daily budget with `429 DAILY_BUDGET_EXHAUSTED`.
10. **Concurrent atomic budget reservation test** (`Promise.all` burst with 5 simultaneous callers when capacity permits 2) proves zero overspend across parallel requests.
11. Per-IP sliding minute window enforces `429 RATE_LIMITED`.
12. Malformed request JSON and oversized input (`>3,000` chars) rejected (`400`) prior to Redis/Groq calls.
13. Model `refusal` payloads (`422 EMPTY_OR_REFUSED_OUTPUT`) and unexpected injected properties (`422 INVALID_AI_SCHEMA`) rejected cleanly.
14. Redis outage mid-request (`reserveBudget` / `acquireConcurrency` throw) fails closed with `503 BUDGET_STORE_UNAVAILABLE`.
15. Sentinel string `"missing"` or empty `""` normalized safely to `null` with `"missing"` provenance.

### 3. `tests/optimizer-page.test.tsx` (4 tests — Feature 1 & Feature 4 UI)
1. Confirms `/optimizer` workspace removes all Day 1 development banners/roadmaps and displays manual + AI intake tabs.
2. Exercises "Load example workload", verifies versioned `localStorage` persistence (`tokenwise.workloads.state`), computes optimization report, verifies KPI cards and per-workload recommendations, and toggles "+ Assumed 20% Meterline".
3. Exercises AI extraction draft review flow (highlighting missing `avgInputTokens`, blocking unreviewed calculation with accessible `role="alert"`).
4. Verifies workspace workload count pill (`1/15 workloads configured`), active mode indicator, `Configure -> Analyze -> Review -> Share` workflow stepper, live deterministic `Est. baseline` calculation, and keyboard/click accessible `InfoHint` tooltip with Escape dismissal.

### 4. `tests/pricing-catalog.test.ts` (4 tests)
Validates six-provider coverage, verified/excluded distinctions (`includedInEngine`), and pricing schema invariants.

### 5. `tests/landing-page.test.tsx` (5 tests)
1. Verifies hero headline/subheadline word limits and `/optimizer` CTA links.
2. Verifies illustrative sample report labels and reconciled math (`$1,620 -> $252.50 -> $202.00`).
3. Verifies 6 required providers and 5 required FAQ questions.
4. Verifies accessible mobile navigation drawer toggle (`aria-expanded`) and strict HTTP security headers in `next.config.ts`.
5. Verifies removal of stale "planned" Day 1 copy and interactive deterministic scenario tab switching + `/optimizer?preset=rag_assistant` link generation.

### 6. `tests/sample-report.test.ts` (1 test)
Verifies arithmetic reconciliation of the landing-page illustrative hero report (`$1,620 -> $252.50 -> $202.00`).

### 7. `tests/reports-and-privacy.test.ts` (7 tests — Feature 5 & Feature 6: Persistence & Sanitization)
1. Server-side deterministic recalculation + cryptographic URL-safe `publicId` generation (`POST /api/reports`).
2. Rejects manipulated client financial totals (`400 INVALID_REQUEST`) and invalid models.
3. Supports idempotent report creation via `idempotencyKey`.
4. Proves PII & confidential text stripping (`email`, `name`, `companyName`, proprietary workload names, internal DB UUIDs) across public snapshots, social metadata, and `og-card` JSX.
5. Handles invalid IDs, missing reports, expired timestamps, revoked visibility, and unreachable databases cleanly.
6. Verifies fail-closed `503` when Redis or Supabase credentials are absent.
7. Verifies `deleteReportIfOrphaned` refuses deletion when a child lead already references the report (preventing `ON DELETE CASCADE` loss under concurrency).

### 8. `tests/leads-email-og.test.ts` (9 tests — Feature 5 & Feature 6: Lead Capture, Thresholds, Email & OG PNGs)
1. Verifies exact CTA threshold boundaries (`$0`, `$49.99`, `$50`, `$1,000`, `$1,000.01`).
2. End-to-end mocked persistence + Resend acceptance + duplicate email suppression.
3. Preserves lead & report on Resend failure and verifies controlled retry without duplicating lead rows.
4. Verifies honest `emailStatus: "failed"` when Resend is unconfigured and orphan report rollback on DB error.
5. Verifies email validation, HTML XSS escaping, no tracking pixels, and per-IP rate limiting (`429`).
6. Verifies unique report-specific titles, canonical URLs, `openGraph.images`, and `twitter.card: summary_large_image`.
7. Renders real `1200x630` PNG bytes via `next/og` `ImageResponse` checking PNG signature and dimensions.
8. Verifies concurrent `POST /api/leads` bursts (`Promise.all`) trigger `sendReportEmail` at most once via atomic per-lead Redis lock (`tokenwise:lock:email:<leadId>`).
9. Enforces per-recipient hourly cap (`EMAIL_RECIPIENT_RPH_LIMIT = 3` across rotating IPs) and global daily email cap (`EMAIL_GLOBAL_RPD_LIMIT = 80`).

### 9. `tests/public-report-ui.test.tsx` (3 tests — Public Report, Share & Lead Capture Components)
1. Verifies read-only `<PublicReportView />` strips custom workload names to generic task labels (`Workload 1 — Chat`).
2. Verifies `<LeadCaptureCard />` submission (including empty optional spend band), failed-email notice, and controlled retry button.
3. Verifies `<ShareReportCard />` calls `POST /api/reports` and invokes `onReportSaved` with public URL metadata.

---

### Live Integration Verification (Executed 2026-12-20 & 2026-12-21)
In addition to the 63 deterministic Vitest checks (mocked in CI so zero paid/external calls run on push), live checks were executed locally:
- **Upstash Redis REST (`meet-sawfly-193325.upstash.io`, 2026-12-20 & 2026-12-21):** Verified `PING`, atomic Lua reservation + usage reconciliation, concurrent 6-request AI budget race (`2` allowed / `4` blocked), `$5.00` cap exhaustion block, concurrent 5-request email lock race (`1` lock winner / `4` blocked), recipient-level hourly limit, global daily email cap, IP RPM limit, concurrency lease, UTC midnight rollover, timeout non-refund retention, and fail-closed `503`.
- **Live HTTP Endpoint & 7-Viewport Browser QA (`http://localhost:3000`, 2026-12-20 – 2026-12-22):** Verified HTTP security headers (`nosniff`, `DENY`, `strict-origin-when-cross-origin`, `Permissions-Policy`), Google Font (`Inter`) load, mobile hamburger drawer & `InfoHint` Escape behavior, dynamic Recharts chunk rendering (`4` SVGs), zero console/page errors, zero horizontal overflow across all **7 viewports (`1920`, `1440`, `1024`, `768`, `430`, `390`, `320`)**, fail-closed `503` without Supabase creds, and distinct `1200x630` PNG generation via `next/og`.
