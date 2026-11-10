"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Button,
  EmptyState,
  FilterChips,
  PageHeader,
  StatusBadge,
  type FilterOption,
  Term,
} from "@/components/ui";
import { useApprovals } from "@/features/approvals/approvalsStore";
import type { Decision } from "@/lib/domain/decision";
import { INITIAL_TRANSACTIONS } from "./mockTransactions";
import { withApproval } from "./outcome";
import { RequestRow } from "./RequestRow";
import { TransactionsSummary } from "./TransactionsSummary";

type Filter = Decision | "ALL";

export function TransactionsPage({ initialOpenId }: { initialOpenId?: string }) {
  const approvals = useApprovals();
  const [filter, setFilter] = useState<Filter>("ALL");
  const [openId, setOpenId] = useState<string | null>(
    INITIAL_TRANSACTIONS.some((t) => t.id === initialOpenId)
      ? (initialOpenId as string)
      : (INITIAL_TRANSACTIONS[0]?.id ?? null),
  );

  // A deep link (?tx=) brings its row into view; the row opens via initial state.
  useEffect(() => {
    if (!initialOpenId) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(`tx-${initialOpenId}`)?.scrollIntoView({
      block: "center",
      behavior: reduce ? "auto" : "smooth",
    });
  }, [initialOpenId]);

  const transactions = useMemo(
    () => INITIAL_TRANSACTIONS.map((tx) => withApproval(tx, approvals)),
    [approvals],
  );

  const options: FilterOption<Filter>[] = (["ALL", "ALLOW", "REVIEW", "BLOCK"] as const).map(
    (value) => ({
      value,
      label: value === "ALL" ? "All" : value[0] + value.slice(1).toLowerCase(),
      count:
        value === "ALL"
          ? transactions.length
          : transactions.filter((tx) => tx.decision === value).length,
    }),
  );

  const visible = filter === "ALL" ? transactions : transactions.filter((tx) => tx.decision === filter);

  return (
    <section className="space-y-6">
      <PageHeader
        title="Transactions"
        description={<>Every payment an agent asked for, the <Term id="decision" /> it got, and whether money moved.</>}
        next="Open any row to see its full audit timeline."
        eyebrow={<StatusBadge tone="neutral">Illustrative demo data</StatusBadge>}
      />

      <TransactionsSummary transactions={transactions} />

      <FilterChips label="Filter by decision" options={options} value={filter} onChange={setFilter} />

      {visible.length === 0 ? (
        <EmptyState
          title={transactions.length === 0 ? "No requests yet" : "No requests with this decision"}
          description={transactions.length === 0 ? "When an agent asks to pay, the request and its decision are recorded here." : "Try another decision filter."}
          action={
            <Button variant="secondary" onClick={() => setFilter("ALL")}>
              Show all
            </Button>
          }
        />
      ) : (
        <ul className="space-y-3">
          {visible.map((tx) => (
            <RequestRow
              key={tx.id}
              tx={tx}
              variant="expandable"
              open={openId === tx.id}
              onToggle={() => setOpenId(openId === tx.id ? null : tx.id)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
