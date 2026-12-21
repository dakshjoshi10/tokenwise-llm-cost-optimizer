import { z } from "zod";
import { OptimizerWorkspaceSchema } from "@/lib/validation/workload";

export const SPEND_BAND_OPTIONS = [
  { value: "under_500", label: "Under $500 / month" },
  { value: "500_to_2500", label: "$500 – $2,500 / month" },
  { value: "2500_to_10000", label: "$2,500 – $10,000 / month" },
  { value: "over_10000", label: "Over $10,000 / month" },
  { value: "unsure", label: "Prefer not to say / unsure" },
] as const;

export const MonthlySpendBandSchema = z.enum([
  "under_500",
  "500_to_2500",
  "2500_to_10000",
  "over_10000",
  "unsure",
]);

export const RequestedLeadActionSchema = z.enum([
  "email_report",
  "meterline_consult",
  "price_drop_alert",
]);

export function normalizeEmail(raw: string): string {
  const trimmed = raw.trim();
  const atIdx = trimmed.lastIndexOf("@");
  if (atIdx <= 0) return trimmed.toLowerCase();
  const local = trimmed.slice(0, atIdx);
  const domain = trimmed.slice(atIdx + 1).toLowerCase();
  // Preserve case sensitivity of local part per RFC while normalizing domain,
  // or lowercase cleanly for standard SaaS deduplication.
  return `${local.toLowerCase()}@${domain}`;
}

export const CreateReportRequestSchema = z
  .object({
    workloads: OptimizerWorkspaceSchema.shape.workloads,
    assumptions: OptimizerWorkspaceSchema.shape.assumptions,
    idempotencyKey: z
      .string()
      .trim()
      .min(8)
      .max(128)
      .optional(),
  })
  .strict();

export const LeadFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .max(120, "Name must be 120 characters or fewer")
      .optional()
      .default(""),
    email: z
      .string()
      .trim()
      .min(3, "Work or personal email is required")
      .max(254, "Email must be 254 characters or fewer")
      .email("Enter a valid email address")
      .transform(normalizeEmail),
    companyName: z
      .string()
      .trim()
      .max(160, "Company name must be 160 characters or fewer")
      .optional()
      .default(""),
    role: z
      .string()
      .trim()
      .max(120, "Role must be 120 characters or fewer")
      .optional()
      .default(""),
    monthlySpendBand: z.preprocess(
      (v) => (v === "" ? null : v),
      MonthlySpendBandSchema.optional().nullable(),
    ),
    requestedAction: RequestedLeadActionSchema.default("email_report"),
    consentAccepted: z.literal(true, {
      error: "Please confirm you want to receive your TokenWise report email.",
    }),
  })
  .strict();

export const CreateLeadRequestSchema = z
  .object({
    reportPublicId: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9_-]{12,32}$/, "Invalid report identifier")
      .optional(),
    workloads: OptimizerWorkspaceSchema.shape.workloads.optional(),
    assumptions: OptimizerWorkspaceSchema.shape.assumptions.optional(),
    name: LeadFormSchema.shape.name,
    email: LeadFormSchema.shape.email,
    companyName: LeadFormSchema.shape.companyName,
    role: LeadFormSchema.shape.role,
    monthlySpendBand: LeadFormSchema.shape.monthlySpendBand,
    requestedAction: RequestedLeadActionSchema.default("email_report"),
    consentAccepted: LeadFormSchema.shape.consentAccepted,
    idempotencyKey: z.string().trim().min(8).max(128).optional(),
  })
  .strict()
  .refine(
    (v) =>
      Boolean(v.reportPublicId) ||
      (Boolean(v.workloads) && Boolean(v.assumptions)),
    {
      message: "Either reportPublicId or workloads + assumptions must be provided",
    },
  );

export type CreateReportRequest = z.infer<typeof CreateReportRequestSchema>;
export type LeadFormInput = z.infer<typeof LeadFormSchema>;
export type CreateLeadRequest = z.infer<typeof CreateLeadRequestSchema>;
