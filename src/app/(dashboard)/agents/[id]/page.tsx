import { AgentDetailPage } from "@/features/agents/AgentDetailPage";
import { getSession } from "@/lib/auth/get-session";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, session] = await Promise.all([params, getSession()]);
  return (
    <AgentDetailPage
      agentId={id}
      workspaceId={session?.workspaceId ?? "ws_demo"}
      role={session?.role ?? "owner"}
    />
  );
}
