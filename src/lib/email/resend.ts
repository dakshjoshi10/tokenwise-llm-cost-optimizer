import { Resend } from "resend";
import type { SanitizedPublicReport } from "@/lib/reports/sanitize";
import type { RequestedLeadAction } from "@/lib/db/repository";
import { buildReportEmailContent } from "@/lib/email/templates";

export interface EmailSendResult {
  status: "accepted" | "failed";
  providerMessageId: string | null;
  errorMessage: string | null;
}

export interface TransactionalEmailSender {
  sendReportEmail(params: {
    to: string;
    recipientName?: string | null;
    report: SanitizedPublicReport;
    reportUrl: string;
    requestedAction: RequestedLeadAction;
    idempotencyKey: string;
  }): Promise<EmailSendResult>;
}

export function isResendConfigured(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return Boolean(env.RESEND_API_KEY?.trim() && env.RESEND_FROM_EMAIL?.trim());
}

export function createResendEmailSender(
  apiKey: string,
  fromEmail: string,
): TransactionalEmailSender {
  if (typeof window !== "undefined") {
    throw new Error("Resend client must only run on the server.");
  }
  const client = new Resend(apiKey);

  return {
    async sendReportEmail({
      to,
      recipientName,
      report,
      reportUrl,
      requestedAction,
      idempotencyKey,
    }) {
      const { subject, html, text } = buildReportEmailContent({
        report,
        reportUrl,
        requestedAction,
        recipientName,
      });

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8_000);

      try {
        // Resend SDK supports `idempotencyKey` option on emails.send
        const sendPromise = client.emails.send(
          {
            from: fromEmail,
            to: [to],
            subject,
            html,
            text,
          },
          { idempotencyKey },
        );

        const racePromise = new Promise<never>((_, reject) => {
          controller.signal.addEventListener("abort", () => {
            reject(new Error("Email provider request timed out after 8s"));
          });
        });

        const response = await Promise.race([sendPromise, racePromise]);
        if (response.error) {
          return {
            status: "failed",
            providerMessageId: null,
            errorMessage:
              response.error.message || "Email provider rejected the request",
          };
        }

        return {
          status: "accepted",
          providerMessageId: response.data?.id ?? null,
          errorMessage: null,
        };
      } catch (err) {
        return {
          status: "failed",
          providerMessageId: null,
          errorMessage:
            err instanceof Error
              ? err.message
              : "Email provider communication failure",
        };
      } finally {
        clearTimeout(timeoutId);
      }
    },
  };
}
