import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ApprovalsPage } from "@/features/approvals/ApprovalsPage";
import { MAX_QUERY_LENGTH, singleParam } from "@/features/transactions/searchParam";
import { getSession } from "@/lib/auth/get-session";

export const metadata: Metadata = { title: "Approvals — Aegora" };

export default async function Page({ searchParams }: { searchParams: Promise<{ agent?: string | string[] }> }) {
  const session = await getSession();
  if (!session) redirect("/login?next=/approvals");
  const agent = singleParam((await searchParams).agent, MAX_QUERY_LENGTH) || undefined;
  // key remounts the client page when the filter changes, so no state leaks between views.
  return (
    <ApprovalsPage
      key={agent ?? "all"}
      agentFilter={agent}
      reviewer={session.email}
      workspaceId={session.workspaceId}
      role={session.role}
    />
  );
}
