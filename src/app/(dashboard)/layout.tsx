import { redirect } from "next/navigation";
import { DashboardShell } from "@/features/dashboard/DashboardShell";
import { NoWorkspaceEmpty } from "@/features/dashboard/NoWorkspaceEmpty";
import { WorkspaceLookupFailed } from "@/features/dashboard/WorkspaceLookupFailed";
import { resolveDashboardAccess } from "@/lib/auth/resolve-dashboard-access";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const access = await resolveDashboardAccess();
  if (access.state === "signed_out") redirect("/login?next=/overview");
  if (access.state === "unverified") redirect("/verify-email");
  if (access.state === "unavailable") return <WorkspaceLookupFailed />;
  if (access.state === "empty") {
    return <NoWorkspaceEmpty email={access.email} emailClaim={access.emailClaim} />;
  }
  return (
    <DashboardShell session={access.session} workspaces={access.workspaces}>
      {children}
    </DashboardShell>
  );
}
