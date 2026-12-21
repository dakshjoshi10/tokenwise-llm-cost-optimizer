-- ============================================================================
-- TokenWise by Meterline — Day 4 Schema Migration
-- Creates isolated `reports` (sanitized snapshots) and `leads` (private PII)
-- with strict constraints, indexes, and fail-closed Row Level Security.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Publicly shareable, PII-free immutable optimization snapshots
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  public_id TEXT UNIQUE NOT NULL CHECK (public_id ~ '^[A-Za-z0-9_-]{12,32}$'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private', 'revoked')),
  schema_version INTEGER NOT NULL DEFAULT 1 CHECK (schema_version >= 1),
  pricing_catalog_version TEXT NOT NULL,
  pricing_verified_date DATE NOT NULL,
  baseline_monthly_usd NUMERIC(14, 4) NOT NULL CHECK (baseline_monthly_usd >= 0),
  optimized_monthly_usd NUMERIC(14, 4) NOT NULL CHECK (optimized_monthly_usd >= 0),
  monthly_savings_usd NUMERIC(14, 4) NOT NULL CHECK (monthly_savings_usd >= 0),
  annual_savings_usd NUMERIC(14, 4) NOT NULL CHECK (annual_savings_usd >= 0),
  savings_percent NUMERIC(5, 2) NOT NULL CHECK (savings_percent >= 0 AND savings_percent <= 100),
  meterline_monthly_discount_usd NUMERIC(14, 4) NOT NULL CHECK (meterline_monthly_discount_usd >= 0),
  threshold_tier TEXT NOT NULL CHECK (
    threshold_tier IN ('high_savings', 'standard_savings', 'low_savings', 'already_efficient')
  ),
  sanitized_workloads JSONB NOT NULL,
  sanitized_report JSONB NOT NULL,
  idempotency_hash TEXT UNIQUE
);

CREATE INDEX IF NOT EXISTS idx_reports_public_id ON public.reports (public_id);
CREATE INDEX IF NOT EXISTS idx_reports_created_at ON public.reports (created_at DESC);

-- 2. Private lead capture records (physically and logically separated from reports)
CREATE TABLE IF NOT EXISTS public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES public.reports (id) ON DELETE CASCADE,
  name TEXT CHECK (name IS NULL OR char_length(name) <= 120),
  email TEXT NOT NULL CHECK (char_length(email) BETWEEN 3 AND 254),
  company_name TEXT CHECK (company_name IS NULL OR char_length(company_name) <= 160),
  role TEXT CHECK (role IS NULL OR char_length(role) <= 120),
  monthly_spend_band TEXT CHECK (
    monthly_spend_band IS NULL
    OR monthly_spend_band IN ('under_500', '500_to_2500', '2500_to_10000', 'over_10000', 'unsure')
  ),
  current_monthly_usd NUMERIC(14, 4) NOT NULL CHECK (current_monthly_usd >= 0),
  estimated_monthly_savings_usd NUMERIC(14, 4) NOT NULL CHECK (estimated_monthly_savings_usd >= 0),
  lead_category TEXT NOT NULL CHECK (
    lead_category IN ('high_savings', 'standard_savings', 'low_savings', 'already_efficient')
  ),
  requested_action TEXT NOT NULL CHECK (
    requested_action IN ('email_report', 'meterline_consult', 'price_drop_alert')
  ),
  consent_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  email_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    email_status IN ('pending', 'accepted', 'failed')
  ),
  email_provider_id TEXT,
  email_error TEXT CHECK (email_error IS NULL OR char_length(email_error) <= 400),
  idempotency_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_leads_report_email_action UNIQUE (report_id, email, requested_action)
);

CREATE INDEX IF NOT EXISTS idx_leads_report_id ON public.leads (report_id);
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON public.leads (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_email_status ON public.leads (email_status);

-- Automatic `updated_at` maintenance on lead status transitions
CREATE OR REPLACE FUNCTION public.set_leads_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_leads_updated_at ON public.leads;
CREATE TRIGGER trg_leads_updated_at
  BEFORE UPDATE ON public.leads
  FOR EACH ROW
  EXECUTE FUNCTION public.set_leads_updated_at();

-- ============================================================================
-- Row Level Security (Fail-Closed Default)
-- Zero permissive anon/authenticated policies are created on either table:
--   - `leads` is strictly inaccessible to non-service-role clients.
--   - Public `/report/[id]` reads are strictly server-mediated using
--     SUPABASE_SERVICE_ROLE_KEY inside Next.js server components / Route Handlers
--     returning the allowlist `sanitized_report` JSON projection only.
-- ============================================================================

ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.reports FROM anon, authenticated;
REVOKE ALL ON public.leads FROM anon, authenticated;
