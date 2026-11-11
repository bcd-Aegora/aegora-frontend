"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Button,
  EmptyState,
  Field,
  FilterChips,
  Notice,
  PageHeader,
  StatusBadge,
  type FilterOption,
  Term,
} from "@/components/ui";
import { useApprovals } from "@/features/approvals/approvalsStore";
import type { Decision } from "@/lib/domain/decision";
import { filterTransactions } from "./filterTransactions";
import { INITIAL_TRANSACTIONS } from "./mockTransactions";
import { withApproval } from "./outcome";
import { RequestRow } from "./RequestRow";
import { TransactionsSummary } from "./TransactionsSummary";

type Filter = Decision | "ALL";

export function TransactionsPage({ initialOpenId }: { initialOpenId?: string }) {
  const approvals = useApprovals();
  const [filter, setFilter] = useState<Filter>("ALL");
  const [query, setQuery] = useState("");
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

  const visible = filterTransactions(transactions, filter, query);
  const filtered = filter !== "ALL" || query.trim() !== "";
  // A stale or mistyped ?tx= link should say so instead of silently showing the default row.
  const linkMissing = Boolean(initialOpenId) && !INITIAL_TRANSACTIONS.some((t) => t.id === initialOpenId);

  return (
    <section className="space-y-6">
      <PageHeader
        title="Payments"
        description={<>Every payment an agent asked for, the <Term id="decision" /> it got, and whether money moved.</>}
        next="Open any row to see its full audit timeline."
        eyebrow={<StatusBadge tone="neutral">Illustrative demo data</StatusBadge>}
      />

      <TransactionsSummary transactions={transactions} />

      {linkMissing ? (
        <Notice tone="warning">
          Request {initialOpenId} was not found in this workspace. It may be from another workspace or an old link.
        </Notice>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(14rem,22rem)] sm:items-end">
        <FilterChips label="Filter by decision" options={options} value={filter} onChange={setFilter} />
        <Field
          label="Search payments"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Agent, provider, service or ID"
          autoComplete="off"
        />
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {visible.length} of {transactions.length} payments shown
      </p>

      {visible.length === 0 ? (
        <EmptyState
          title={transactions.length === 0 ? "No payments yet" : "No payments match"}
          description={transactions.length === 0 ? "When an agent asks to pay, the request and its decision are recorded here." : "Nothing matches this decision and search. Clear them to see every payment."}
          action={
            filtered ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setFilter("ALL");
                  setQuery("");
                }}
              >
                Clear filters
              </Button>
            ) : undefined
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
