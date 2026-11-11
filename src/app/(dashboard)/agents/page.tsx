import { AgentsPage } from "@/features/agents/AgentsPage";
import { getSession } from "@/lib/auth/get-session";

export default async function Page() {
  const session = await getSession();
  return (
    <AgentsPage
      workspaceId={session?.workspaceId ?? "ws_demo"}
      role={session?.role ?? "owner"}
    />
  );
}
