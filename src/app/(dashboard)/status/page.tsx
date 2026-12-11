import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StatusPage } from "@/features/status/StatusPage";
import { getSession } from "@/lib/auth/get-session";

export const metadata: Metadata = { title: "System status — Aegora" };

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login?next=/status");
  return <StatusPage workspaceId={session.workspaceId} role={session.role} />;
}
