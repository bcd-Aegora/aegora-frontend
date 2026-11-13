"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Button,
  EmptyState,
  Field,
  FilterChips,
  MenuSelect,
  Notice,
  PageHeader,
  StatusBadge,
  type FilterOption,
  type TimelineStep,
  Term,
} from "@/components/ui";
import { useApprovals } from "@/features/approvals/approvalsStore";
import { ApiClient } from "@/lib/api/client";
import { describeApiError, type ApiFailure } from "@/lib/api/describeApiError";
import type { Decision } from "@/lib/domain/decision";
import { filterTransactions, OUTCOME_GROUP_OPTIONS, type OutcomeGroup } from "./filterTransactions";
import { mapAuditTimeline } from "./mapAuditTimeline";
import { mapApiTransactions } from "./mapTransactions";
import { INITIAL_TRANSACTIONS } from "./mockTransactions";
import { withApproval } from "./outcome";
import { RequestRow } from "./RequestRow";
import { sortTransactions, TX_SORT_OPTIONS, type TxSort } from "./sortTransactions";
import { TransactionsSummary } from "./TransactionsSummary";
import type { Transaction } from "./types";

type Filter = Decision | "ALL";

export function TransactionsPage({
  initialOpenId,
  workspaceId = "ws_demo",
}: {
  initialOpenId?: string;
  workspaceId?: string;
}) {
  const approvals = useApprovals();
  const api = useMemo(() => new ApiClient({ workspaceId }), [workspaceId]);
  const live = api.isConfigured();

  const [rows, setRows] = useState<Transaction[]>(live ? [] : [...INITIAL_TRANSACTIONS]);
  const [loading, setLoading] = useState(live);
  const [loadFailure, setLoadFailure] = useState<ApiFailure | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [filter, setFilter] = useState<Filter>("ALL");
  const [query, setQuery] = useState("");
  const [outcome, setOutcome] = useState<OutcomeGroup>("ALL");
  const [sort, setSort] = useState<TxSort>("NEWEST");
  // Demo mode opens the requested row (or the first) straight away; live mode picks once rows load.
  const [openId, setOpenId] = useState<string | null>(() =>
    live
      ? null
      : INITIAL_TRANSACTIONS.some((t) => t.id === initialOpenId)
        ? (initialOpenId as string)
        : (INITIAL_TRANSACTIONS[0]?.id ?? null),
  );

  const [auditByTx, setAuditByTx] = useState<
    Record<string, { steps: TimelineStep[] | null; loading: boolean; error: string | null }>
  >({});
  const auditAttempted = useRef(new Set<string>());

  useEffect(() => {
    if (!live) return;

    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        await api.bootstrapDemo();
        const [agents, services, providers, txs, receipts] = await Promise.all([
          api.listAgents(),
          api.listServices(),
          api.listProviders(),
          api.listTransactions(),
          api.listReceipts(),
        ]);
        if (!cancelled) {
          const mapped = mapApiTransactions({
            rows: txs,
            agents,
            services,
            providers,
            receipts,
          });
          setRows(mapped);
          setLoadFailure(null);
          const preferred =
            initialOpenId && mapped.some((t) => t.id === initialOpenId)
              ? initialOpenId
              : (mapped[0]?.id ?? null);
          setOpenId(preferred);
        }
      } catch (error) {
        if (!cancelled) {
          setLoadFailure(
            describeApiError(error, { mode: "loading", subject: "payments" }),
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, live, reloadKey, initialOpenId]);

  // Deep-link scroll.
  useEffect(() => {
    if (!initialOpenId || loading) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(`tx-${initialOpenId}`)?.scrollIntoView({
      block: "center",
      behavior: reduce ? "auto" : "smooth",
    });
  }, [initialOpenId, loading, rows]);

  // When a live row opens, fetch audit timeline + freshest receipt for that payment request.
  useEffect(() => {
    if (!live || !openId) return;
    const tx = rows.find((row) => row.id === openId);
    const paymentRequestId = tx?.paymentRequestId;
    if (!tx || !paymentRequestId) return;
    if (auditAttempted.current.has(openId)) return;
    auditAttempted.current.add(openId);

    let cancelled = false;
    setAuditByTx((current) => ({
      ...current,
      [openId]: { steps: null, loading: true, error: null },
    }));

    (async () => {
      try {
        const [timeline, receipt] = await Promise.all([
          api.getAuditTimeline(paymentRequestId),
          api.getReceiptByPaymentRequest(paymentRequestId).catch(() => null),
        ]);
        if (cancelled) return;
        if (receipt) {
          setRows((current) =>
            current.map((row) =>
              row.id === openId
                ? {
                    ...row,
                    receiptHash: receipt.receiptHash,
                    anchorTx:
                      receipt.anchorStatus === "ANCHORED"
                        ? (receipt.anchorReference ?? undefined)
                        : row.anchorTx,
                  }
                : row,
            ),
          );
        }
        setAuditByTx((current) => ({
          ...current,
          [openId]: {
            steps: mapAuditTimeline(timeline),
            loading: false,
            error: null,
          },
        }));
      } catch (error) {
        if (cancelled) return;
        const failure = describeApiError(error, { mode: "loading", subject: "audit trail" });
        setAuditByTx((current) => ({
          ...current,
          [openId]: { steps: null, loading: false, error: failure.text },
        }));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [api, live, openId, rows]);

  const transactions = useMemo(
    () => (live ? rows : rows.map((tx) => withApproval(tx, approvals))),
    [approvals, live, rows],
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

  const visible = useMemo(
    () => sortTransactions(filterTransactions(transactions, filter, query, outcome), sort),
    [transactions, filter, query, outcome, sort],
  );
  const filtered = filter !== "ALL" || query.trim() !== "" || outcome !== "ALL";
  const linkMissing =
    Boolean(initialOpenId) && !transactions.some((t) => t.id === initialOpenId);

  return (
    <section className="premium-scope space-y-7">
      <PageHeader
        title="Payments"
        description={
          <>
            Every payment an agent asked for, the <Term id="decision" /> it got, and whether money
            moved.
          </>
        }
        next="Open any row to see its full audit timeline."
        eyebrow={
          <StatusBadge tone={live ? "success" : "neutral"}>
            {live ? "Live settlement ledger" : "Illustrative demo data"}
          </StatusBadge>
        }
      />

      {loadFailure ? (
        <Notice tone={loadFailure.tone}>
          {loadFailure.text}{" "}
          {loadFailure.retryable ? (
            <Button variant="secondary" onClick={() => setReloadKey((n) => n + 1)}>
              Retry
            </Button>
          ) : null}
        </Notice>
      ) : null}

      {live ? (
        <Notice tone="warning">
          Settlement ledger only: rows appear after settle. Decision and policy version come from the
          payment request. Preflight-only intents that never settled are not listed yet.
        </Notice>
      ) : null}

      <TransactionsSummary transactions={transactions} />

      {linkMissing ? (
        <Notice tone="warning">
          Request {initialOpenId} was not found in this workspace. It may be from another workspace or
          an old link.
        </Notice>
      ) : null}

      <div className="space-y-3">
        <Field
          label="Search payments"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Agent, provider, service or ID"
          autoComplete="off"
        />
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <FilterChips label="Filter by decision" options={options} value={filter} onChange={setFilter} />
          <div className="flex flex-wrap items-center gap-2">
            <MenuSelect
              label="Outcome"
              value={outcome}
              onChange={setOutcome}
              options={OUTCOME_GROUP_OPTIONS}
              align="right"
            />
            <MenuSelect label="Sort" value={sort} onChange={setSort} options={TX_SORT_OPTIONS} align="right" />
          </div>
        </div>
        {filtered ? (
          <div className="flex flex-wrap items-center gap-3 text-sm text-brand-muted">
            <span aria-hidden="true">
              Showing {visible.length} of {transactions.length}
            </span>
            <button
              type="button"
              onClick={() => {
                setFilter("ALL");
                setQuery("");
                setOutcome("ALL");
              }}
              className="font-semibold text-brand-indigo underline-offset-4 hover:underline"
            >
              Clear search and filters
            </button>
          </div>
        ) : null}
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {visible.length} of {transactions.length} payments shown
      </p>

      {loading ? (
        <EmptyState title="Loading payments…" description="Fetching the workspace settlement ledger." />
      ) : visible.length === 0 ? (
        <EmptyState
          title={transactions.length === 0 ? "No payments yet" : "No payments match"}
          description={
            transactions.length === 0
              ? live
                ? "Settle an ALLOW (or approved REVIEW) from the policy simulator to create the first ledger row."
                : "When an agent asks to pay, the request and its decision are recorded here."
              : "Nothing matches this decision and search. Clear them to see every payment."
          }
          action={
            filtered ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setFilter("ALL");
                  setQuery("");
                  setOutcome("ALL");
                }}
              >
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="space-y-4">
          {visible.map((tx) => {
            const audit = auditByTx[tx.id];
            return (
              <RequestRow
                key={tx.id}
                tx={tx}
                variant="expandable"
                open={openId === tx.id}
                onToggle={() => setOpenId(openId === tx.id ? null : tx.id)}
                auditSteps={live ? (audit?.steps ?? null) : undefined}
                auditLoading={live ? Boolean(audit?.loading) : false}
                auditError={live ? (audit?.error ?? null) : null}
              />
            );
          })}
        </ul>
      )}
    </section>
  );
}
