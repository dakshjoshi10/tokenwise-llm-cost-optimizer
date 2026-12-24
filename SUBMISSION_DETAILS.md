# TokenWise by Meterline — Credex Round 1 Submission Details

**Candidate Name:** Daksh Joshi  
**Project Name:** TokenWise by Meterline  
**Tagline:** Smarter models. Lower costs.  
**GitHub Repository:** https://github.com/dakshjoshi10/tokenwise-llm-cost-optimizer  
**Live Deployment:** https://tokenwise-llm-cost-optimizer-kappa.vercel.app/  
**Demo Video:** `[PENDING: Record 2–3 min walkthrough using DEMO_SCRIPT.md and paste public URL here before submitting]`  
**Sample Public Report:** `[PENDING: Configure SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY + APP_URL in Vercel, run supabase/migrations/20261221_001_reports_and_leads.sql, generate a report via /optimizer, and paste its /report/<publicId> URL here]`

---

## Technology Stack

Next.js 16 (App Router), React 19, TypeScript (strict mode), Tailwind CSS v4, React Hook Form + Zod, Recharts (lazy-loaded with `next/dynamic`), Lucide React, Vitest + React Testing Library (`64` tests), Groq Structured Outputs (`openai/gpt-oss-20b`), Upstash Redis REST Lua (`$5/day` atomic spend cap, rate limiting & per-lead concurrency locks), `@supabase/supabase-js` (PostgreSQL with fail-closed RLS), Resend (transactional HTML/plain-text emails), `next/og` (`1200x630` dynamic Open Graph PNG cards), GitHub Actions CI, and Vercel.

---

## Project Description

TokenWise is a free, zero-login LLM Cost Optimization and Intelligence Platform built for engineering leads and startup founders to diagnose wasted API expenditure and generate qualified enterprise routing leads for Meterline. Visitors enter production workloads manually or describe them in plain English via a schema-validated Groq AI extractor—surfacing explicit, inferred, and missing values for mandatory review before computation. A deterministic TypeScript cost engine then evaluates sequential, non-double-counted savings across verified 6-provider pricing (`PRICING_SOURCES.md`) and benchmark-backed task quality tiers (`MODEL_TIERS.md`): model sizing, prompt caching (with write fees and prefix floors), 24h async batching (respecting non-stacking provider rules), intelligent routing, and Meterline's optional 20% committed-capacity scenario. Post-value lead capture enforces assignment threshold CTAs (`>$1k`, `$50–$1k`, `<$50`, `$0`) and generates PII-stripped `/report/[id]` links paired with dynamic 1200×630 Open Graph previews.

---

## Verification Metrics

- **Final Automated Test Count:** **64 passing tests** across 9 Vitest test files (`0` failed, `0` skipped), exceeding the assignment minimum of 8 (`16` cost-engine tests incl. double-counting proofs, `15` AI/budget-guard tests, `33` UI/pricing/privacy/lead/email/OG tests).
- **Mobile Lighthouse Scores (`docs/lighthouse/`, audited 2026-12-23 on Vercel):**
  - `/` (Landing Page): Performance **100**, Accessibility **96**, Best Practices **100**, SEO **100** (`LCP 1.1s`, `CLS 0`, `TBT 10ms`)
  - `/optimizer` (Calculator): Performance **100**, Accessibility **100**, Best Practices **100**, SEO **100** (`LCP 0.9s`, `CLS 0`, `TBT 10ms`)
  - `/report/sampleReport1234` (Fallback State): Performance **100**, Accessibility **100**, Best Practices **100**, SEO **60** *(intentional `noindex`)*
- **Git Commit Cadence:** 6 distinct calendar dates (`2026-12-18`, `2026-12-20`, `2026-12-21`, `2026-12-22`, `2026-12-23`, `2026-12-24`) on `main` (`>= 5` required).

---

## Known Limitations & Pre-Submission Checklist for Candidate

1. **External Credentials Pending (`Supabase` + `Resend` + `APP_URL`):** `GROQ_API_KEY` and `UPSTASH_REDIS_*` are live in production, while `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, and `APP_URL` remain unconfigured in `.env.local` and Vercel Project Settings (so `/api/reports` and `/api/leads` fail closed with `503 STORAGE_UNAVAILABLE` until configured).
2. **Customer Conversations (`CUSTOMER_CONVERSATIONS.md`):** 3 genuine 10–15 minute interviews (150–300 words each with `>=3` direct quotes) must be filled in using your real notes.
3. **Personal Confirmations:** Fill actual hours worked in `BUILD_LOG.md` and personal `1–10` self-ratings in Question 5 of `RETRO.md`.
4. **Demo Video Recording:** Record a 2–3 minute walkthrough following `DEMO_SCRIPT.md` and link it in `README.md` and this sheet before submitting the Google Form.
