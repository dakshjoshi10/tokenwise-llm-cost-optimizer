import { randomBytes } from "node:crypto";

const PUBLIC_ID_REGEX = /^[A-Za-z0-9_-]{12,32}$/;

/**
 * Resolves the canonical application origin solely from trusted server/build
 * environment configuration — never from untrusted Host/Forwarded headers.
 */
export function getCanonicalOrigin(
  env: Record<string, string | undefined> = process.env,
): string {
  const candidates = [env.APP_URL, env.NEXT_PUBLIC_APP_URL];
  for (const raw of candidates) {
    const trimmed = raw?.trim();
    if (!trimmed) continue;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.origin;
      }
    } catch {
      // Ignore malformed env URL candidate and fall through
    }
  }
  return "http://localhost:3000";
}

export function buildPublicReportUrl(
  publicId: string,
  env: Record<string, string | undefined> = process.env,
): string {
  const origin = getCanonicalOrigin(env);
  return `${origin}/report/${encodeURIComponent(publicId)}`;
}

export function isLocalOrigin(origin: string): boolean {
  try {
    const host = new URL(origin).hostname;
    return host === "localhost" || host === "127.0.0.1" || host === "::1";
  } catch {
    return true;
  }
}

export function generatePublicReportId(): string {
  // 12 random bytes = 96 bits entropy, 16-char URL-safe base64url string
  return randomBytes(12).toString("base64url");
}

export function isValidPublicReportId(value: string): boolean {
  return PUBLIC_ID_REGEX.test(value);
}

export function escapeHtml(unsafe: string): string {
  return unsafe
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
