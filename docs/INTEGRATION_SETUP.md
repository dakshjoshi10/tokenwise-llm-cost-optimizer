# TokenWise — External Integrations Setup & Security Guide

**Last Updated:** 2026-12-21  
**Applies to:** Supabase PostgreSQL, Resend Transactional Email, Upstash Redis, and Groq Structured Outputs

---

## 1. Environment Variables Summary

Copy `.env.example` to `.env.local` for local development and configure identical server-side secrets in Vercel Project Settings before production deployment. Never expose server credentials via `NEXT_PUBLIC_` variables or commit `.env.local`.

| Variable | Visibility | Required For | Verification Status (2026-12-21) |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_URL` | Client/Build | Canonical base URL on client share UI | Verified (`http://localhost:3000`) |
| `APP_URL` | Server | Authoritative origin for `/api/reports`, `/api/leads`, email links, and metadata | Configured with fallback to `NEXT_PUBLIC_APP_URL` |
| `GROQ_API_KEY`, `GROQ_MODEL` | Server only | Plain-English intake (`openai/gpt-oss-20b`) | Live verified |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Server only | Atomic `$5/day` AI cap & per-IP rate limits across `/api/intake`, `/api/reports`, `/api/leads` | Live verified |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Server only | Persistent immutable report snapshots (`reports`) and private lead capture (`leads`) | Pending live project credentials |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Server only | Transactional report summary emails | Pending live API key & verified sender |

---

## 2. Supabase PostgreSQL Setup

1. Create a free Supabase project at `https://supabase.com`.
2. Apply the version-controlled SQL migration in `supabase/migrations/20261221_001_reports_and_leads.sql` via the Supabase SQL Editor or Supabase CLI (`supabase db push`).
3. Verify schema highlights created by the migration:
   - **`public.reports`**: Stores cryptographically random `public_id` (`12–32` URL-safe characters), `visibility` (`public | private | revoked`), optional `expires_at`, pricing catalog version + verification date, nonnegative numeric financials, `threshold_tier`, allowlist-sanitized `sanitized_report` JSONB, and optional `idempotency_hash`.
   - **`public.leads`**: Stores private `email`, optional `company_name` / `role` / `monthly_spend_band`, `requested_action` (`email_report | meterline_consult | price_drop_alert`), `email_status` (`pending | accepted | failed`), `email_provider_id`, and unique constraint `UNIQUE (report_id, email, requested_action)` preventing duplicate lead rows on retries.
4. **Row Level Security & Access Model:**
   - Both `reports` and `leads` enable RLS (`ENABLE ROW LEVEL SECURITY`) with `REVOKE ALL ON ... FROM anon, authenticated`.
   - Zero public browser policies exist. Privileged database calls occur strictly server-side using `SUPABASE_SERVICE_ROLE_KEY` inside `src/lib/db/repository.ts`.
   - Public routes (`/report/[id]` and `/report/[id]/opengraph-image`) query only `findPublicReportForView(publicId)` which projects `sanitized_report` and never reads `public.leads`.
5. Retrieve **Project URL** (`SUPABASE_URL`) and **Service Role Secret** (`SUPABASE_SERVICE_ROLE_KEY`) from *Project Settings -> API* and add them to `.env.local` (server-side only).

---

## 3. Resend Transactional Email Setup

1. Create a Resend account (`https://resend.com`) and generate a sending API key (`RESEND_API_KEY`).
2. **Sender Domain Restrictions (Important):**
   - Resend's sandbox sender (`onboarding@resend.dev`) only permits sending to the Resend account owner's verified email address.
   - To send reports to arbitrary user emails in production, add and verify DNS DKIM/SPF records for a custom domain under *Resend -> Domains* and set `RESEND_FROM_EMAIL` (for example, `TokenWise Reports <reports@yourdomain.com>`).
3. **Reliability & Retry Behavior (`src/lib/email/resend.ts` & `src/lib/leads/lead-service.ts`):**
   - Outbound Resend requests enforce an 8-second timeout and pass a scoped `Idempotency-Key` (`lead:<leadId>:<minuteBucket>`).
   - Reports and leads persist **before** calling Resend; if Resend fails or is unconfigured, the lead row records `email_status = 'failed'`, preserves the report link, and lets the user trigger a controlled retry against the existing lead row without creating duplicate leads.
   - An accepted Resend HTTP response sets `email_status = 'accepted'` (not `"delivered"`), reflecting actual API acceptance semantics.

---

## 4. Public Report Privacy Model & Origin Trust

- **Allowlist Sanitization (`src/lib/reports/sanitize.ts`):** `sanitizeReportForPublic` constructs an explicit Zod-validated allowlist DTO replacing user-entered workload titles with generic task labels (`Workload 1 — Chat`, `Workload 2 — Classification & Extraction`). Emails, personal names, company names, internal UUIDs, IPs, and raw AI prompts are never persisted in `sanitized_report`.
- **Canonical URL Generation (`src/lib/utils/url.ts`):** `getCanonicalOrigin()` reads strictly from trusted `APP_URL` / `NEXT_PUBLIC_APP_URL` rather than untrusted HTTP `Host` headers. Locally generated share links are flagged `isLocalOrigin: true` in the UI.

---

## 5. Rate Limits & Idempotency Locks Across Endpoints (Upstash Redis)

All rate-limit counters reuse the existing Upstash Redis REST instance (`src/lib/ai/budget-guard.ts`) in distinct namespaces so they never interfere with the `$5/day` LLM spend key (`tokenwise:llm:budget:YYYY-MM-DD`):

| Control | Redis Key Namespace | Default Limit | Failure Mode When Redis Unavailable |
| :--- | :--- | :--- | :--- |
| `POST /api/intake` | `tokenwise:rl:ip:<ipHash>:<minute>` | `6 req/min/IP`, `maxConcurrent = 5`, `$5/day` cap | Fail-closed `503` (manual calculator works offline) |
| `POST /api/reports` | `tokenwise:rl:reports:<ipHash>:<minute>` | `10 req/min/IP` | Fail-closed `503` (local calculation remains visible) |
| `POST /api/leads` | `tokenwise:rl:leads:<ipHash>:<minute>` | `5 req/min/IP` | Fail-closed `503` |
| Concurrent email lock | `tokenwise:lock:email:<leadId>` | `maxConcurrent = 1`, `30s` TTL | Returns `503` before sending; preserves saved report & lead |
| Email IP limit | `tokenwise:rl:email:<ipHash>:<hour>` | `5 emails/hour/IP` | Preserves report/lead cleanly, sets `emailStatus: 'failed'` |
| Email recipient limit | `tokenwise:rl:email:recipient:<emailHash>:<hour>` | `3 emails/hour/recipient` | Preserves report/lead cleanly, sets `emailStatus: 'failed'` |
| Email global daily cap | `tokenwise:rl:email:global:<utcDate>` | `80 emails/UTC day` | Preserves report/lead cleanly, sets `emailStatus: 'failed'` |
