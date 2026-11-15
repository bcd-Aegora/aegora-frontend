import { OverviewPage } from "@/features/dashboard/OverviewPage";
import { getSession } from "@/lib/auth/get-session";

export default async function Page() {
  const session = await getSession();
  return (
    <OverviewPage
      workspaceId={session?.workspaceId ?? "ws_demo"}
      role={session?.role ?? "owner"}
    />
  );
}
