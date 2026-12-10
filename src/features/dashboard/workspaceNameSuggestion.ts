export const WORKSPACE_NAME_MAX_LENGTH = 80;

const CONSUMER_EMAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "msn.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "yahoo.com",
  "ymail.com",
  "proton.me",
  "protonmail.com",
  "fastmail.com",
  "hey.com",
  "aol.com",
  "qq.com",
  "163.com",
  "126.com",
  "example.com",
  "example.org",
  "example.net",
]);

const TWO_PART_TLDS = new Set([
  "co.uk",
  "org.uk",
  "ac.uk",
  "com.au",
  "net.au",
  "org.au",
  "co.nz",
  "co.jp",
  "ne.jp",
  "or.jp",
  "com.sg",
  "com.br",
  "com.mx",
  "co.in",
  "co.kr",
  "com.hk",
  "com.tw",
]);

/**
 * Derives a clean, editable workspace name suggestion from a work email domain.
 * Returns null for consumer providers or malformed addresses so we never suggest "Gmail".
 */
export function suggestWorkspaceNameFromEmail(email: string): string | null {
  const trimmed = email.trim().toLowerCase();
  const atIndex = trimmed.lastIndexOf("@");
  if (atIndex < 1 || atIndex === trimmed.length - 1) return null;

  const domain = trimmed.slice(atIndex + 1);
  if (!domain.includes(".") || CONSUMER_EMAIL_DOMAINS.has(domain)) return null;

  const parts = domain.split(".").filter(Boolean);
  if (parts.length < 2) return null;

  const lastTwo = `${parts[parts.length - 2]}.${parts[parts.length - 1]}`;
  const dropCount = parts.length >= 3 && TWO_PART_TLDS.has(lastTwo) ? 2 : 1;
  const hostParts = parts.slice(0, parts.length - dropCount);
  if (hostParts.length === 0) return null;

  const primary = hostParts[hostParts.length - 1];

  const words = primary
    .split(/[-_]+/)
    .map((word) => word.replace(/[^a-z0-9]/gi, ""))
    .filter(Boolean);

  if (words.length === 0) return null;

  const formatted = words
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

  if (formatted.length < 2 || formatted.length > WORKSPACE_NAME_MAX_LENGTH) return null;
  return formatted;
}

export type WorkspaceNameValidation =
  | { ok: true; value: string }
  | { ok: false; message: string };

/**
 * Client-side pre-check for the workspace name field.
 * The backend remains authoritative for workspace creation rules.
 */
export function validateWorkspaceName(raw: string): WorkspaceNameValidation {
  const value = raw.trim();
  if (!value) {
    return { ok: false, message: "Enter a workspace name to continue." };
  }
  if (value.length < 2) {
    return { ok: false, message: "Use at least 2 characters for the workspace name." };
  }
  if (value.length > WORKSPACE_NAME_MAX_LENGTH) {
    return {
      ok: false,
      message: `Keep the workspace name under ${WORKSPACE_NAME_MAX_LENGTH} characters.`,
    };
  }
  return { ok: true, value };
}

/** True when the user arrived from an invite link (`?invited=1`). Pure UI hint, never auth. */
export function isInviteArrival(value: string | null | undefined): boolean {
  return value === "1" || value === "true";
}
