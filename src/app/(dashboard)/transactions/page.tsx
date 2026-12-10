import type { Metadata } from "next";
import { TransactionsPage } from "@/features/transactions/TransactionsPage";
import { MAX_QUERY_LENGTH, singleParam } from "@/features/transactions/searchParam";
import { getSession } from "@/lib/auth/get-session";

export const metadata: Metadata = { title: "Payments — Aegora" };

export default async function Page({ searchParams }: { searchParams: Promise<{ tx?: string | string[]; q?: string | string[] }> }) {
  const session = await getSession();
  const params = await searchParams;
  const tx = singleParam(params.tx);
  const q = singleParam(params.q, MAX_QUERY_LENGTH);
  // key remounts the client page when a deep link changes, so the target row opens.
  return (
    <TransactionsPage
      key={`${tx ?? "all"}|${q ?? ""}`}
      initialOpenId={tx}
      initialQuery={q}
      workspaceId={session?.workspaceId ?? "ws_demo"}
      role={session?.role ?? "owner"}
    />
  );
}
