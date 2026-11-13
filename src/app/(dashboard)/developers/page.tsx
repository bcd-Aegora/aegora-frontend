import type { Metadata } from "next";
import { DevelopersPage } from "@/features/developers/DevelopersPage";
import { getSession } from "@/lib/auth/get-session";

export const metadata: Metadata = { title: "Developers — Aegora" };

export default async function Page() {
  const session = await getSession();
  return (
    <DevelopersPage
      workspaceId={session?.workspaceId ?? "ws_demo"}
      role={session?.role ?? "owner"}
    />
  );
}
