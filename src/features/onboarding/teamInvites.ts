import type { ApiWorkspaceRole } from "@/lib/api/types";
import { DEMO_ROLE_PROFILES } from "@/lib/auth/demo";
import { isValidInviteEmail } from "@/features/settings/inviteMessage";

/**
 * Roles offered during setup. Owner is left out on purpose: a second owner is a bigger
 * decision than first-run setup should prompt, and Settings → Members still offers it.
 */
export const SETUP_INVITE_ROLES = ["ADMIN", "DEVELOPER", "REVIEWER"] as const satisfies readonly ApiWorkspaceRole[];

export type SetupInviteRole = (typeof SETUP_INVITE_ROLES)[number];

export const DEFAULT_SETUP_INVITE_ROLE: SetupInviteRole = "DEVELOPER";

export function setupRoleLabel(role: ApiWorkspaceRole): string {
  return DEMO_ROLE_PROFILES[role.toLowerCase() as keyof typeof DEMO_ROLE_PROFILES].label;
}

export function setupRoleSummary(role: ApiWorkspaceRole): string {
  return DEMO_ROLE_PROFILES[role.toLowerCase() as keyof typeof DEMO_ROLE_PROFILES].summary;
}

export type InviteEmailCheck = { ok: true; value: string } | { ok: false; message: string };

/**
 * Client-side pre-check before calling the members API, so obvious mistakes get a precise
 * message without a round trip. The API stays authoritative for normalisation and access.
 */
export function checkSetupInviteEmail(
  raw: string,
  ownerEmail: string,
  alreadyInvited: readonly string[],
): InviteEmailCheck {
  const value = raw.trim().toLowerCase();
  if (!value) return { ok: false, message: "Enter your teammate's work email." };
  if (!isValidInviteEmail(value)) {
    return { ok: false, message: "That email address does not look right. Check it and try again." };
  }
  if (value === ownerEmail.trim().toLowerCase()) {
    return { ok: false, message: "That's your own email. You're already the owner." };
  }
  if (alreadyInvited.some((email) => email.trim().toLowerCase() === value)) {
    return { ok: false, message: `${value} is already on the list.` };
  }
  return { ok: true, value };
}
