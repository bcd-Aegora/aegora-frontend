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
 * Text an owner copies into their own chat or email when no invite email was sent, so the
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

export type InviteEmailNotice = {
  tone: "success" | "warning" | "neutral";
  title: string;
  body: string;
};

/**
 * What to tell the owner after adding someone by email, based on the API's `inviteEmail`
 * outcome. `sent` only means the provider accepted the message, so the copy fallback
 * stays available in every case. A missing outcome is treated as "not emailed".
 */
export function inviteEmailNotice(
  outcome: "sent" | "skipped" | "failed" | undefined,
  email: string,
): InviteEmailNotice {
  switch (outcome) {
    case "sent":
      return {
        tone: "success",
        title: `Invite emailed to ${email}`,
        body: "It can take a few minutes and may land in spam. If they cannot find it, copy the message below and send it yourself.",
      };
    case "failed":
      return {
        tone: "warning",
        title: `Added ${email}, but the invite email did not send`,
        body: "Their access is saved. Copy the message below and send it from your own chat or email.",
      };
    default:
      return {
        tone: "neutral",
        title: `Send this to ${email}`,
        body: "Aegora did not email this invite. Email may be turned off, or this workspace reached its daily invite email limit. Copy the message and send it yourself.",
      };
  }
}
