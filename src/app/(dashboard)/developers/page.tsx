import type { Metadata } from "next";
import { DevelopersPage } from "@/features/developers/DevelopersPage";
import { getSession } from "@/lib/auth/get-session";

export const metadata: Metadata = {
  title: "Developers — Aegora",
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ agent?: string | string[] }>;
}) {
  const session = await getSession();
  const params = await searchParams;
  const agentId =
    typeof params.agent === "string" ? params.agent : "";

  return (
    <DevelopersPage
      key={`${session?.workspaceId ?? "ws_demo"}:${agentId}`}
      workspaceId={session?.workspaceId ?? "ws_demo"}
      role={session?.role ?? "owner"}
      initialAgentId={agentId}
    />
  );
}