import type { ApiAccountStatus, ApiWorkspaceSummary } from "@/lib/api/types";
import { mapWorkspaceRole } from "./map-workspace-role";
import type { Session } from "./types";

export type DashboardAccess =
  | { state: "signed_out" }
  /** Signed in, but the identity provider has not confirmed the email yet. */
  | { state: "unverified"; userId: string; email: string }
  | { state: "empty"; userId: string; email: string; emailClaim: boolean }
  /** Memberships could not be loaded (rate limit, outage, misconfiguration). Not the same as none. */
  | { state: "unavailable" }
  | { state: "ready"; session: Session; workspaces: ApiWorkspaceSummary[] };

/**
 * Where a signed-in OIDC person belongs, from `GET /v1/me`.
 *
 * An unverified email comes first: invites only bind to a verified address, so showing
 * "create a workspace" before verification would strand an invited person in a new,
 * empty workspace. UX only: the API is what refuses to bind an unverified email.
 */
export function dashboardAccessFromAccount(
  me: ApiAccountStatus,
  context: { userId: string; sessionEmail: string; preferredWorkspaceId?: string },
): DashboardAccess {
  const email = me.email ?? context.sessionEmail;
  if (!me.emailVerified) {
    return { state: "unverified", userId: context.userId, email };
  }

  // A verified address the API can see is what lets invites match.
  const emailClaim = me.email !== null;
  const empty = { state: "empty" as const, userId: context.userId, email, emailClaim };
  if (me.workspaces.length === 0) return empty;

  const chosen =
    (context.preferredWorkspaceId
      ? me.workspaces.find((row) => row.id === context.preferredWorkspaceId)
      : undefined) ?? me.workspaces[0];
  const role = mapWorkspaceRole(chosen.role);
  if (!role) return empty;

  return {
    state: "ready",
    session: {
      kind: "oidc",
      userId: context.userId,
      email,
      workspaceId: chosen.id,
      workspaceName: chosen.name,
      role,
      emailClaim,
    },
    workspaces: me.workspaces,
  };
}
