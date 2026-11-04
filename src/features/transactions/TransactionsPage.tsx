"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useState } from "react";
import {
  Button,
  Card,
  DecisionBadge,
  EmptyState,
  Facts,
  FilterChips,
  PageHeader,
  StatusBadge,
  Timeline,
  type FilterOption,
} from "@/components/ui";
import { useApprovals } from "@/features/approvals/approvalsStore";
import type { Decision } from "@/lib/domain/decision";
import { formatAmount, formatUtc, shortHash } from "@/lib/format";
import { INITIAL_TRANSACTIONS } from "./mockTransactions";
import { OUTCOME_LABEL, OUTCOME_MONEY, OUTCOME_TONE, withApproval } from "./outcome";
import { buildTimeline } from "./timeline";
import type { Transaction } from "./types";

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
        description="Every payment request an agent made, and exactly what happened to it."
        eyebrow={<StatusBadge tone="neutral">Illustrative demo data</StatusBadge>}
      />

      <FilterChips label="Filter by decision" options={options} value={filter} onChange={setFilter} />

      {visible.length === 0 ? (
        <EmptyState
          title="No requests with this decision"
          description="Try another decision filter."
          action={
            <Button variant="secondary" onClick={() => setFilter("ALL")}>
              Show all
            </Button>
          }
        />
      ) : (
        <ul className="space-y-3">
          {visible.map((tx) => (
            <TransactionRow
              key={tx.id}
              tx={tx}
              open={openId === tx.id}
              onToggle={() => setOpenId(openId === tx.id ? null : tx.id)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function TransactionRow({
  tx,
  open,
  onToggle,
}: {
  tx: Transaction;
  open: boolean;
  onToggle: () => void;
}) {
  const panelId = useId();
  return (
    <li id={`tx-${tx.id}`} className="scroll-mt-24">
      <Card className={`!p-0 overflow-hidden ${open ? "!border-brand-indigo/40" : ""}`}>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={panelId}
          className="grid w-full gap-2 p-4 text-left transition hover:bg-brand-pearl/70 sm:grid-cols-[1fr_auto] sm:items-center sm:p-5"
        >
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2">
              <DecisionBadge decision={tx.decision} />
              <StatusBadge tone={OUTCOME_TONE[tx.outcome]}>{OUTCOME_LABEL[tx.outcome]}</StatusBadge>
            </span>
            <span className="mt-2 block text-base font-semibold break-words">
              {tx.agentName} → {tx.providerName}
              <span className="font-normal text-brand-muted"> · {tx.serviceName}</span>
            </span>
            <span className="mt-0.5 block text-xs text-brand-muted">
              {formatUtc(tx.requestedAt)} · policy v{tx.policyVersion}
            </span>
          </span>
          <span className="flex items-center justify-between gap-3 sm:flex-col sm:items-end sm:gap-0.5">
            <span className="font-display text-xl font-bold tracking-tight tabular-nums">
              {formatAmount(tx.amount, tx.asset)}
            </span>
            <span className="text-xs text-brand-muted">
              {tx.network}
              <span aria-hidden="true" className="ml-2 inline-block">
                {open ? "▴" : "▾"}
              </span>
              <span className="sr-only">{open ? " Hide timeline" : " Show timeline"}</span>
            </span>
          </span>
        </button>

        {open ? (
          <div id={panelId} className="grid gap-6 border-t border-brand-indigo/10 bg-brand-pearl/40 p-4 sm:p-5 lg:grid-cols-[1fr_1fr]">
            <div className="space-y-4">
              <p className="text-sm font-semibold">{OUTCOME_MONEY[tx.outcome]}</p>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold text-brand-indigo">
                {tx.approvalId ? (
                  <Link href="/approvals" className="underline underline-offset-2">
                    {tx.outcome === "AWAITING_APPROVAL" ? "Decide in Approvals" : `Approval ${tx.approvalId}`}
                  </Link>
                ) : null}
                {tx.txHash || tx.anchorTx ? (
                  <Link href="/trust" className="underline underline-offset-2">
                    See on-chain evidence
                  </Link>
                ) : null}
                <Link href={`/agents`} className="underline underline-offset-2">
                  {tx.agentName}
                </Link>
              </div>
              <Facts
                items={[
                  { label: "Amount", value: formatAmount(tx.amount, tx.asset) },
                  { label: "Network", value: tx.network },
                  { label: "Provider", value: `${tx.providerName}${tx.providerVerified ? "" : " (unverified)"}` },
                  { label: "Service", value: tx.serviceName },
                  { label: "Policy version", value: `v${tx.policyVersion}` },
                  { label: "Correlation ID", value: tx.correlationId },
                  { label: "Request hash", value: shortHash(tx.requestHash) },
                  ...(tx.txHash ? [{ label: "Transaction hash", value: shortHash(tx.txHash) }] : []),
                ]}
              />
            </div>
            <div>
              <h3 className="mb-3 font-display text-base font-semibold">Audit timeline</h3>
              <Timeline label={`Audit timeline for ${tx.id}`} steps={buildTimeline(tx)} />
            </div>
          </div>
        ) : null}
      </Card>
    </li>
  );
}
