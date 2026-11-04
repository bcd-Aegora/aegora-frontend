import type { Metadata } from "next";
import { TransactionsPage } from "@/features/transactions/TransactionsPage";

export const metadata: Metadata = { title: "Transactions — Aegora" };

export default function Page() {
  return <TransactionsPage />;
}
