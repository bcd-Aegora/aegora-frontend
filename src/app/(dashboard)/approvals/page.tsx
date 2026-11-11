import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ApprovalsPage } from "@/features/approvals/ApprovalsPage";
import { getSession } from "@/lib/auth/get-session";

export const metadata: Metadata = { title: "Approvals — Aegora" };

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login?next=/approvals");
  return (
    <ApprovalsPage
      reviewer={session.email}
      workspaceId={session.workspaceId}
      role={session.role}
    />
  );
}
