import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { SanitizedPublicReport } from "@/lib/reports/sanitize";
import type { ThresholdTier } from "@/lib/optimization/types";

export type ReportVisibility = "public" | "private" | "revoked";
export type EmailDeliveryStatus = "pending" | "accepted" | "failed";
export type MonthlySpendBand =
  | "under_500"
  | "500_to_2500"
  | "2500_to_10000"
  | "over_10000"
  | "unsure";
export type RequestedLeadAction =
  | "email_report"
  | "meterline_consult"
  | "price_drop_alert";

export interface StoredReportRecord {
  id: string;
  publicId: string;
  createdAt: string;
  expiresAt: string | null;
  visibility: ReportVisibility;
  sanitizedReport: SanitizedPublicReport;
}

export type PublicReportLookupResult =
  | { status: "found"; report: SanitizedPublicReport; expiresAt: string | null }
  | { status: "not_found" }
  | { status: "expired" }
  | { status: "unavailable_visibility" };

export interface InsertReportInput {
  publicId: string;
  schemaVersion: number;
  pricingCatalogVersion: string;
  pricingVerifiedDate: string;
  baselineMonthlyUsd: number;
  optimizedMonthlyUsd: number;
  monthlySavingsUsd: number;
  annualSavingsUsd: number;
  savingsPercent: number;
  meterlineMonthlyDiscountUsd: number;
  thresholdTier: ThresholdTier;
  sanitizedReport: SanitizedPublicReport;
  idempotencyHash?: string | null;
}

export interface UpsertLeadInput {
  reportId: string;
  name: string | null;
  email: string;
  companyName: string | null;
  role: string | null;
  monthlySpendBand: MonthlySpendBand | null;
  currentMonthlyUsd: number;
  estimatedMonthlySavingsUsd: number;
  leadCategory: ThresholdTier;
  requestedAction: RequestedLeadAction;
  consentAccepted: boolean;
  idempotencyKey?: string | null;
}

export interface StoredLeadRecord {
  id: string;
  reportId: string;
  email: string;
  requestedAction: RequestedLeadAction;
  emailStatus: EmailDeliveryStatus;
  emailProviderId: string | null;
  emailError: string | null;
  createdAt: string;
}

export interface ReportAndLeadRepository {
  insertReport(input: InsertReportInput): Promise<StoredReportRecord>;
  findPublicReportForView(
    publicId: string,
    now?: Date,
  ): Promise<PublicReportLookupResult>;
  findReportInternalByPublicId(
    publicId: string,
  ): Promise<{ id: string; sanitizedReport: SanitizedPublicReport } | null>;
  deleteReportIfOrphaned(reportId: string): Promise<boolean>;
  upsertLeadForReport(input: UpsertLeadInput): Promise<{
    lead: StoredLeadRecord;
    alreadyAccepted: boolean;
  }>;
  updateLeadEmailStatus(
    leadId: string,
    update: {
      emailStatus: EmailDeliveryStatus;
      emailProviderId?: string | null;
      emailError?: string | null;
    },
  ): Promise<void>;
}

function assertServerOnly() {
  if (typeof window !== "undefined") {
    throw new Error("Database repository must only execute on the server.");
  }
}

export function isSupabaseConfigured(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return Boolean(
    env.SUPABASE_URL?.trim() && env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
  );
}

interface DbReportRow {
  id: string;
  public_id: string;
  created_at: string;
  expires_at: string | null;
  visibility: ReportVisibility;
  sanitized_report: SanitizedPublicReport;
}

interface DbLeadRow {
  id: string;
  report_id: string;
  email: string;
  requested_action: RequestedLeadAction;
  email_status: EmailDeliveryStatus;
  email_provider_id: string | null;
  email_error: string | null;
  created_at: string;
}

export function createSupabaseRepository(
  supabaseUrl: string,
  serviceRoleKey: string,
): ReportAndLeadRepository {
  assertServerOnly();
  const client = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return {
    async insertReport(input) {
      if (input.idempotencyHash) {
        const { data: existing, error: lookupError } = await client
          .from("reports")
          .select("id, public_id, created_at, expires_at, visibility, sanitized_report")
          .eq("idempotency_hash", input.idempotencyHash)
          .maybeSingle<DbReportRow>();

        if (lookupError) {
          throw new Error(`Database error checking report idempotency`);
        }
        if (existing) {
          return {
            id: existing.id,
            publicId: existing.public_id,
            createdAt: existing.created_at,
            expiresAt: existing.expires_at,
            visibility: existing.visibility,
            sanitizedReport: existing.sanitized_report,
          };
        }
      }

      const { data, error } = await client
        .from("reports")
        .insert({
          public_id: input.publicId,
          visibility: "public",
          schema_version: input.schemaVersion,
          pricing_catalog_version: input.pricingCatalogVersion,
          pricing_verified_date: input.pricingVerifiedDate,
          baseline_monthly_usd: input.baselineMonthlyUsd,
          optimized_monthly_usd: input.optimizedMonthlyUsd,
          monthly_savings_usd: input.monthlySavingsUsd,
          annual_savings_usd: input.annualSavingsUsd,
          savings_percent: input.savingsPercent,
          meterline_monthly_discount_usd: input.meterlineMonthlyDiscountUsd,
          threshold_tier: input.thresholdTier,
          sanitized_workloads: input.sanitizedReport.workloads,
          sanitized_report: input.sanitizedReport,
          idempotency_hash: input.idempotencyHash ?? null,
        })
        .select("id, public_id, created_at, expires_at, visibility, sanitized_report")
        .single<DbReportRow>();

      if (error || !data) {
        if (error?.code === "23505" && input.idempotencyHash) {
          const { data: raceHit } = await client
            .from("reports")
            .select(
              "id, public_id, created_at, expires_at, visibility, sanitized_report",
            )
            .eq("idempotency_hash", input.idempotencyHash)
            .maybeSingle<DbReportRow>();
          if (raceHit) {
            return {
              id: raceHit.id,
              publicId: raceHit.public_id,
              createdAt: raceHit.created_at,
              expiresAt: raceHit.expires_at,
              visibility: raceHit.visibility,
              sanitizedReport: raceHit.sanitized_report,
            };
          }
        }
        throw new Error("Unable to persist report snapshot");
      }

      return {
        id: data.id,
        publicId: data.public_id,
        createdAt: data.created_at,
        expiresAt: data.expires_at,
        visibility: data.visibility,
        sanitizedReport: data.sanitized_report,
      };
    },

    async findPublicReportForView(publicId, now = new Date()) {
      const { data, error } = await client
        .from("reports")
        .select("public_id, created_at, expires_at, visibility, sanitized_report")
        .eq("public_id", publicId)
        .maybeSingle<Omit<DbReportRow, "id">>();

      if (error) {
        throw new Error("Unable to look up public report");
      }
      if (!data) {
        return { status: "not_found" };
      }
      if (data.visibility !== "public") {
        return { status: "unavailable_visibility" };
      }
      if (data.expires_at && new Date(data.expires_at).getTime() <= now.getTime()) {
        return { status: "expired" };
      }
      return {
        status: "found",
        report: data.sanitized_report,
        expiresAt: data.expires_at,
      };
    },

    async findReportInternalByPublicId(publicId) {
      const { data, error } = await client
        .from("reports")
        .select("id, sanitized_report")
        .eq("public_id", publicId)
        .maybeSingle<{ id: string; sanitized_report: SanitizedPublicReport }>();

      if (error) {
        throw new Error("Unable to verify report reference");
      }
      if (!data) return null;
      return { id: data.id, sanitizedReport: data.sanitized_report };
    },

    async deleteReportIfOrphaned(reportId) {
      // Never delete a report if any concurrent request already attached a lead
      // (prevents ON DELETE CASCADE from dropping leads on rollback).
      const { count, error: countError } = await client
        .from("leads")
        .select("id", { count: "exact", head: true })
        .eq("report_id", reportId);

      if (countError || (count ?? 0) > 0) {
        return false;
      }

      const { error: deleteError } = await client
        .from("reports")
        .delete()
        .eq("id", reportId);
      return !deleteError;
    },

    async upsertLeadForReport(input) {
      const { data: existing, error: fetchErr } = await client
        .from("leads")
        .select(
          "id, report_id, email, requested_action, email_status, email_provider_id, email_error, created_at",
        )
        .eq("report_id", input.reportId)
        .eq("email", input.email)
        .eq("requested_action", input.requestedAction)
        .maybeSingle<DbLeadRow>();

      if (fetchErr) {
        throw new Error("Unable to check existing lead submission");
      }

      if (existing) {
        return {
          lead: {
            id: existing.id,
            reportId: existing.report_id,
            email: existing.email,
            requestedAction: existing.requested_action,
            emailStatus: existing.email_status,
            emailProviderId: existing.email_provider_id,
            emailError: existing.email_error,
            createdAt: existing.created_at,
          },
          alreadyAccepted: existing.email_status === "accepted",
        };
      }

      const { data: inserted, error: insertErr } = await client
        .from("leads")
        .insert({
          report_id: input.reportId,
          name: input.name,
          email: input.email,
          company_name: input.companyName,
          role: input.role,
          monthly_spend_band: input.monthlySpendBand,
          current_monthly_usd: input.currentMonthlyUsd,
          estimated_monthly_savings_usd: input.estimatedMonthlySavingsUsd,
          lead_category: input.leadCategory,
          requested_action: input.requestedAction,
          consent_accepted: input.consentAccepted,
          email_status: "pending",
          idempotency_key: input.idempotencyKey ?? null,
        })
        .select(
          "id, report_id, email, requested_action, email_status, email_provider_id, email_error, created_at",
        )
        .single<DbLeadRow>();

      if (insertErr || !inserted) {
        if (insertErr?.code === "23505") {
          const { data: raceExisting } = await client
            .from("leads")
            .select(
              "id, report_id, email, requested_action, email_status, email_provider_id, email_error, created_at",
            )
            .eq("report_id", input.reportId)
            .eq("email", input.email)
            .eq("requested_action", input.requestedAction)
            .maybeSingle<DbLeadRow>();
          if (raceExisting) {
            return {
              lead: {
                id: raceExisting.id,
                reportId: raceExisting.report_id,
                email: raceExisting.email,
                requestedAction: raceExisting.requested_action,
                emailStatus: raceExisting.email_status,
                emailProviderId: raceExisting.email_provider_id,
                emailError: raceExisting.email_error,
                createdAt: raceExisting.created_at,
              },
              alreadyAccepted: raceExisting.email_status === "accepted",
            };
          }
        }
        throw new Error("Unable to persist lead record");
      }

      return {
        lead: {
          id: inserted.id,
          reportId: inserted.report_id,
          email: inserted.email,
          requestedAction: inserted.requested_action,
          emailStatus: inserted.email_status,
          emailProviderId: inserted.email_provider_id,
          emailError: inserted.email_error,
          createdAt: inserted.created_at,
        },
        alreadyAccepted: false,
      };
    },

    async updateLeadEmailStatus(leadId, update) {
      const { error } = await client
        .from("leads")
        .update({
          email_status: update.emailStatus,
          email_provider_id: update.emailProviderId ?? null,
          email_error: update.emailError
            ? update.emailError.slice(0, 400)
            : null,
        })
        .eq("id", leadId);

      if (error) {
        throw new Error("Unable to update lead delivery state");
      }
    },
  };
}

/**
 * Deterministic in-memory test repository used strictly in automated Vitest suites.
 */
export function createInMemoryTestRepository(): ReportAndLeadRepository & {
  reportsByPublicId: Map<string, StoredReportRecord>;
  leadsById: Map<string, StoredLeadRecord & { companyName: string | null }>;
} {
  const reportsByPublicId = new Map<string, StoredReportRecord>();
  const reportsById = new Map<string, StoredReportRecord>();
  const idempotencyToPublicId = new Map<string, string>();
  const leadsById = new Map<
    string,
    StoredLeadRecord & { companyName: string | null }
  >();

  return {
    reportsByPublicId,
    leadsById,

    async insertReport(input) {
      if (input.idempotencyHash) {
        const existingPublic = idempotencyToPublicId.get(input.idempotencyHash);
        if (existingPublic) {
          const hit = reportsByPublicId.get(existingPublic);
          if (hit) return hit;
        }
      }
      const record: StoredReportRecord = {
        id: randomUUID(),
        publicId: input.publicId,
        createdAt: input.sanitizedReport.createdAt,
        expiresAt: null,
        visibility: "public",
        sanitizedReport: input.sanitizedReport,
      };
      reportsByPublicId.set(record.publicId, record);
      reportsById.set(record.id, record);
      if (input.idempotencyHash) {
        idempotencyToPublicId.set(input.idempotencyHash, record.publicId);
      }
      return record;
    },

    async findPublicReportForView(publicId, now = new Date()) {
      const record = reportsByPublicId.get(publicId);
      if (!record) return { status: "not_found" };
      if (record.visibility !== "public") {
        return { status: "unavailable_visibility" };
      }
      if (
        record.expiresAt &&
        new Date(record.expiresAt).getTime() <= now.getTime()
      ) {
        return { status: "expired" };
      }
      return {
        status: "found",
        report: record.sanitizedReport,
        expiresAt: record.expiresAt,
      };
    },

    async findReportInternalByPublicId(publicId) {
      const record = reportsByPublicId.get(publicId);
      if (!record) return null;
      return { id: record.id, sanitizedReport: record.sanitizedReport };
    },

    async deleteReportIfOrphaned(reportId) {
      for (const lead of leadsById.values()) {
        if (lead.reportId === reportId) {
          return false;
        }
      }
      const record = reportsById.get(reportId);
      if (!record) return false;
      reportsByPublicId.delete(record.publicId);
      reportsById.delete(reportId);
      return true;
    },

    async upsertLeadForReport(input) {
      for (const existing of leadsById.values()) {
        if (
          existing.reportId === input.reportId &&
          existing.email === input.email &&
          existing.requestedAction === input.requestedAction
        ) {
          return {
            lead: existing,
            alreadyAccepted: existing.emailStatus === "accepted",
          };
        }
      }

      const lead: StoredLeadRecord & { companyName: string | null } = {
        id: randomUUID(),
        reportId: input.reportId,
        email: input.email,
        companyName: input.companyName,
        requestedAction: input.requestedAction,
        emailStatus: "pending",
        emailProviderId: null,
        emailError: null,
        createdAt: new Date().toISOString(),
      };
      leadsById.set(lead.id, lead);
      return { lead, alreadyAccepted: false };
    },

    async updateLeadEmailStatus(leadId, update) {
      const lead = leadsById.get(leadId);
      if (lead) {
        lead.emailStatus = update.emailStatus;
        lead.emailProviderId = update.emailProviderId ?? null;
        lead.emailError = update.emailError ?? null;
      }
    },
  };
}
