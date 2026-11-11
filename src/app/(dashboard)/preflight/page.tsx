import type { Metadata } from "next";
import { PreflightPage } from "@/features/preflight/PreflightPage";
import { getSession } from "@/lib/auth/get-session";

export const metadata: Metadata = { title: "Policy simulator — Aegora" };

export default async function Page() {
  const session = await getSession();
  return (
    <PreflightPage
      workspaceId={session?.workspaceId ?? "ws_demo"}
      role={session?.role ?? "owner"}
    />
  );
}
