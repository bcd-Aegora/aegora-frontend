import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { NewWorkspaceStep } from "@/features/onboarding/NewWorkspaceStep";
import { resolveDashboardAccess } from "@/lib/auth/resolve-dashboard-access";
import { loadWorkspaceQuota } from "@/lib/auth/workspace-quota";

export const metadata: Metadata = {
  title: "Create another workspace — Aegora",
};

/**
 * Create a workspace when you already have one. Someone with none gets the first-workspace screen
 * at /overview instead, and demo sessions cannot create workspaces. The API enforces the per-owner limit.
 */
export default async function NewWorkspacePage() {
  const access = await resolveDashboardAccess();
  if (access.state === "signed_out") redirect("/login?next=/workspaces/new");
  if (access.state === "unverified") redirect("/verify-email");
  if (access.state === "empty" || access.state === "unavailable") redirect("/overview");

  const { session } = access;
  if (session.kind !== "oidc") redirect("/overview");

  const quota = await loadWorkspaceQuota();
  return <NewWorkspaceStep email={session.email} currentWorkspaceName={session.workspaceName} quota={quota} />;
}
