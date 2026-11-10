"use client";

import { EmptyState } from "@/components/ui";
import { RequestRow } from "./RequestRow";
import { sortByRequestedAtDesc } from "./sortTransactions";
import type { Transaction } from "./types";

export function RecentRequests(props: {
  transactions: readonly Transaction[];
  limit?: number;
}): React.JSX.Element {
  const { transactions, limit = 5 } = props;

  if (transactions.length === 0) {
    return (
      <EmptyState
        title="No requests yet"
        description="When an agent asks to pay, the request and its decision show up here."
      />
    );
  }

  const items = sortByRequestedAtDesc(transactions).slice(0, limit);

  return (
    <ul className="divide-y divide-brand-indigo/10">
      {items.map((tx) => (
        <RequestRow key={tx.id} tx={tx} variant="compact" />
      ))}
    </ul>
  );
}
