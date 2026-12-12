import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SetupTeamStep } from "@/features/onboarding/SetupTeamStep";
import { resolveDashboardAccess } from "@/lib/auth/resolve-dashboard-access";

export const metadata: Metadata = {
  title: "Invite your team — Aegora",
};

/**
 * Setup step 2, reached right after creating a workspace. Only a real (OIDC) owner of the
 * current workspace sees it; everyone else goes where they would have gone anyway.
 * Hiding the page is UX only: the members API enforces who may add people.
 */
export default async function WelcomePage() {
  const access = await resolveDashboardAccess();
  if (access.state === "signed_out") redirect("/login?next=/welcome");
  if (access.state === "unverified") redirect("/verify-email");
  if (access.state === "empty" || access.state === "unavailable") redirect("/overview");

  const { session } = access;
  if (session.kind !== "oidc" || session.role !== "owner") redirect("/overview");

  return (
    <SetupTeamStep email={session.email} workspaceId={session.workspaceId} workspaceName={session.workspaceName} />
  );
}
