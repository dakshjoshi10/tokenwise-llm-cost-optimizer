# TokenWise — Automated Test Suite & Verification Guide

**Last Updated:** 2026-12-20  
**Framework:** Vitest v5.1.2 (`jsdom` + `@testing-library/react`)  
**Total Automated Coverage:** 6 test files · 42 passing tests (exceeds the assignment minimum of 8 tests: >= 5 cost engine + >= 2 LLM output validation)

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

### 3. `tests/optimizer-page.test.tsx` (3 tests — Feature 1 & Feature 4 UI)
1. Confirms `/optimizer` workspace removes all Day 1 development banners/roadmaps and displays manual + AI intake tabs.
2. Exercises "Load example workload", verifies versioned `localStorage` persistence (`tokenwise.workloads.state`), computes optimization report, verifies KPI cards and per-workload recommendations, and toggles "+ Assumed 20% Meterline".
3. Exercises AI extraction draft review flow (highlighting missing `avgInputTokens`, blocking unreviewed calculation with accessible `role="alert"`).

### 4. `tests/pricing-catalog.test.ts` (4 tests)
Validates six-provider coverage, verified/excluded distinctions (`includedInEngine`), and pricing schema invariants.

### 5. `tests/landing-page.test.tsx` (3 tests)
Verifies hero copy constraints, illustrative label honesty, 5 FAQ items, and zero horizontal link/layout omissions.

### 6. `tests/sample-report.test.ts` (1 test)
Verifies arithmetic reconciliation of the landing-page illustrative hero report (`$1,620 -> $252.50 -> $202.00`).

---

### Live Integration Verification (Executed 2026-12-20)
In addition to the 42 deterministic Vitest unit/component checks (mocked in CI so zero paid credits run on push), live integration checks were executed locally against `.env.local` credentials:
- **Upstash Redis REST (`meet-sawfly-193325.upstash.io`):** Verified `PING`, atomic Lua reservation + usage reconciliation, concurrent 6-request race (`2` allowed, `4` blocked at cap), `$5.00` cap exhaustion block, IP RPM limit, concurrency lease acquire/release, UTC midnight date rollover keys, timeout non-refund retention, and fail-closed `503` on broken Redis host using isolated `tokenwise:test:audit:*` keys cleaned up after execution.
- **Browser Live AI Flow (`http://localhost:3000/optimizer`):** Verified `GET /api/intake -> aiEnabled: true`, live multi-workload & single-workload extraction via Groq `openai/gpt-oss-20b`, explicit/inferred/missing review UI completion, deterministic calculation, and `390px` mobile layout with 0 console/runtime errors.
