import type { Metadata } from "next";
import { TransactionsPage } from "@/features/transactions/TransactionsPage";

export const metadata: Metadata = { title: "Transactions — Aegora" };

export default async function Page({ searchParams }: { searchParams: Promise<{ tx?: string }> }) {
  const { tx } = await searchParams;
  // key remounts the client page when a deep link changes, so the target row opens.
  return <TransactionsPage key={tx ?? "all"} initialOpenId={tx} />;
}
