import type { Metadata } from "next";
import { TransactionsPage } from "@/features/transactions/TransactionsPage";
import { getSession } from "@/lib/auth/get-session";

export const metadata: Metadata = { title: "Payments — Aegora" };

export default async function Page({ searchParams }: { searchParams: Promise<{ tx?: string; q?: string }> }) {
  const session = await getSession();
  const { tx, q } = await searchParams;
  // key remounts the client page when a deep link changes, so the target row opens.
  return (
    <TransactionsPage
      key={`${tx ?? "all"}|${q ?? ""}`}
      initialOpenId={tx}
      initialQuery={q}
      workspaceId={session?.workspaceId ?? "ws_demo"}
    />
  );
}
