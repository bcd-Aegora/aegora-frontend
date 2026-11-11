import type { Metadata } from "next";
import { PoliciesPage } from "@/features/policies/PoliciesPage";
import { getSession } from "@/lib/auth/get-session";

export const metadata: Metadata = { title: "Policies — Aegora" };

export default async function Page() {
  const session = await getSession();
  return (
    <PoliciesPage
      workspaceId={session?.workspaceId ?? "ws_demo"}
      role={session?.role ?? "owner"}
    />
  );
}
