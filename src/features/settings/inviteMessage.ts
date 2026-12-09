/** Practical email check for an invite field. The API performs the authoritative normalisation. */
export function isValidInviteEmail(value: string): boolean {
  const email = value.trim();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Appends `?next=/overview?invited=1` to the sign-in URL so an invitee whose email
 * does not match lands in Invite-first mode instead of accidentally creating a workspace.
 */
export function inviteSignInUrl(signInUrl: string): string {
  const trimmed = signInUrl.trim();
  const nextValue = "/overview?invited=1";
  try {
    const url = new URL(trimmed);
    if (!url.searchParams.has("next")) {
      url.searchParams.set("next", nextValue);
    }
    return url.toString();
  } catch {
    const sep = trimmed.includes("?") ? "&" : "?";
    return `${trimmed}${sep}next=${encodeURIComponent(nextValue)}`;
  }
}

/**
 * Text an owner copies into their own chat or email. Aegora sends nothing, so the
 * invitee needs the workspace name, the role, the sign-in address, and the exact email.
 */
export function inviteMessage(input: {
  workspaceName: string;
  email: string;
  roleLabel: string;
  signInUrl: string;
}): string {
  return [
    `You have been added to "${input.workspaceName}" on Aegora as ${input.roleLabel}.`,
    `Sign in at ${inviteSignInUrl(input.signInUrl)} using ${input.email.trim().toLowerCase()}.`,
    "If you already have an account, sign in there. If the page shows No invite found or Create your workspace, tell me so I can check the invite.",
  ].join("\n\n");
}
