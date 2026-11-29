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
  StatePanel,
  StatusBadge,
  type FilterOption,
  Term,
} from "@/components/ui";
import { useApprovals } from "@/features/approvals/approvalsStore";
import { useF17DemoView } from "./demoViewPreference";
import { ApiClient } from "@/lib/api/client";
import { describeApiError, type ApiFailure } from "@/lib/api/describeApiError";
import type { Decision } from "@/lib/domain/decision";
import { filterTransactions, OUTCOME_GROUP_OPTIONS, type OutcomeGroup } from "./filterTransactions";
import { mapApiTransactions } from "./mapTransactions";
import { INITIAL_TRANSACTIONS } from "./mockTransactions";
import { getJourneyStage, getPrimaryAction } from "./journeyState";
import { withApproval } from "./outcome";
import { PaymentDrawer } from "./PaymentDrawer";
import { RequestRow } from "./RequestRow";
import { sortTransactions, TX_SORT_OPTIONS, type TxSort } from "./sortTransactions";
import { TransactionsSummary } from "./TransactionsSummary";
import type { Transaction } from "./types";
import { applyTxPreset, type TxViewPreset } from "./viewPresets";

type Filter = Decision | "UNKNOWN" | "ALL";

const TX_VIEW_PRESET_LABELS: Record<TxViewPreset, string> = {
  NEEDS_ACTION: "Needs action",
  EXPIRING_SOON: "Expiring soon",
  HIGH_RISK: "High risk",
};

export function TransactionsPage({
  initialOpenId,
  initialQuery,
  workspaceId = "ws_demo",
}: {
  initialOpenId?: string;
  initialQuery?: string;
  workspaceId?: string;
}) {
  const approvals = useApprovals();
  const api = useMemo(() => new ApiClient({ workspaceId }), [workspaceId]);
  const configured = api.isConfigured();
  const { demo, ready: modeReady, chooseDemo } = useF17DemoView(configured);
  const live = configured && !demo;

  const [rows, setRows] = useState<Transaction[]>(configured ? [] : [...INITIAL_TRANSACTIONS]);
  const [loading, setLoading] = useState(configured);
  const [loadFailure, setLoadFailure] = useState<ApiFailure | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [filter, setFilter] = useState<Filter>("ALL");
  const [query, setQuery] = useState(initialQuery ?? "");
  const [outcome, setOutcome] = useState<OutcomeGroup>("ALL");
  const [sort, setSort] = useState<TxSort>("NEWEST");
  const [activePreset, setActivePreset] = useState<TxViewPreset | null>(null);
  // Only a deep link opens a payment unasked; nothing is opened by default.
  const [openId, setOpenId] = useState<string | null>(() =>
    !live && INITIAL_TRANSACTIONS.some((t) => t.id === initialOpenId)
      ? (initialOpenId as string)
      : null,
  );
  const triggerRef = useRef<HTMLElement | null>(null);

  const selectPreset = (preset: TxViewPreset) => {
    const state = applyTxPreset(preset);
    setFilter(state.filter);
    setOutcome(state.outcome);
    setSort(state.sort);
    setQuery(state.query);
    setActivePreset(preset);
  };

  const clearPreset = () => {
    setFilter("ALL");
    setOutcome("ALL");
    setSort("NEWEST");
    setQuery("");
    setActivePreset(null);
  };

  const changeMode = (nextDemo: boolean) => {
    chooseDemo(nextDemo);
    setRows(nextDemo ? [...INITIAL_TRANSACTIONS] : []);
    setLoadFailure(null);
    setLoading(!nextDemo);
    setOpenId(null);
  };

  useEffect(() => {
    if (!modeReady) return;
    let cancelled = false;
    if (!live) {
      queueMicrotask(() => {
        if (cancelled) return;
        setRows([...INITIAL_TRANSACTIONS]);
        setLoading(false);
        setLoadFailure(null);
        if (initialOpenId && INITIAL_TRANSACTIONS.some((t) => t.id === initialOpenId)) {
          setOpenId(initialOpenId);
        }
      });
      return () => { cancelled = true; };
    }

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
          if (initialOpenId && mapped.some((t) => t.id === initialOpenId)) setOpenId(initialOpenId);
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
  }, [api, live, modeReady, reloadKey, initialOpenId]);

  // Give focus back to the row that opened the drawer once it has closed.
  useEffect(() => {
    if (openId === null) triggerRef.current?.focus();
  }, [openId]);

  const transactions = useMemo(
    () => (live ? rows : rows.map((tx) => withApproval(tx, approvals))),
    [approvals, live, rows],
  );

  const unrecorded = transactions.filter((tx) => tx.decision === null).length;
  // "Not recorded" only appears when such rows exist, so it never adds noise to a clean ledger.
  const filterValues: readonly Filter[] = unrecorded > 0 ? ["ALL", "ALLOW", "REVIEW", "BLOCK", "UNKNOWN"] : ["ALL", "ALLOW", "REVIEW", "BLOCK"];
  const options: FilterOption<Filter>[] = filterValues.map((value) => ({
    value,
    label: value === "ALL" ? "All" : value === "UNKNOWN" ? "Not recorded" : value[0] + value.slice(1).toLowerCase(),
    count:
      value === "ALL"
        ? transactions.length
        : transactions.filter((tx) => (tx.decision ?? "UNKNOWN") === value).length,
  }));

  const visible = useMemo(
    () => sortTransactions(filterTransactions(transactions, filter, query, outcome), sort),
    [transactions, filter, query, outcome, sort],
  );
  const openTx = transactions.find((t) => t.id === openId) ?? null;
  const filtered = filter !== "ALL" || query.trim() !== "" || outcome !== "ALL";
  const hasUnknownSettlement = visible.some(
    (tx) => getPrimaryAction(getJourneyStage(tx)) === "RETRY_SETTLEMENT",
  );
  const linkMissing =
    modeReady && Boolean(initialOpenId) &&
    !loading &&
    !loadFailure &&
    !transactions.some((t) => t.id === initialOpenId);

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
        next="Open any row to see why it was decided and what happened next."
        eyebrow={
          <StatusBadge tone={live ? "success" : "neutral"}>
            {live ? "Live settlement ledger" : "Illustrative demo data"}
          </StatusBadge>
        }
      />

      {configured && modeReady ? (
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => changeMode(live)}>
            {live ? "Try demo payments (no backend)" : "Return to live payments"}
          </Button>
        </div>
      ) : null}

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
      ) : (
        <Notice tone="info">
          Demo records only. Payment outcomes and blockchain hashes in this sample ledger are
          illustrative; no actual USDC was transferred.
        </Notice>
      )}

      <TransactionsSummary transactions={transactions} />

      {linkMissing ? (
        <Notice tone="warning">
          Request {initialOpenId} was not found in this workspace. It may be from another workspace or
          an old link.
        </Notice>
      ) : null}

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => selectPreset("NEEDS_ACTION")}>
            Needs action
          </Button>
          <Button variant="secondary" onClick={() => selectPreset("EXPIRING_SOON")}>
            Expiring soon
          </Button>
          <Button variant="secondary" onClick={() => selectPreset("HIGH_RISK")}>
            High risk
          </Button>
        </div>
        {activePreset ? (
          <div className="flex flex-wrap items-center gap-3 text-sm text-brand-muted">
            <span>Active preset: {TX_VIEW_PRESET_LABELS[activePreset]}</span>
            <button
              type="button"
              onClick={clearPreset}
              className="font-semibold text-brand-indigo underline-offset-4 hover:underline"
            >
              Clear preset
            </button>
          </div>
        ) : null}
        <Field
          label="Search payments"
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActivePreset(null);
          }}
          placeholder="Agent, provider, service or ID"
          autoComplete="off"
        />
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <FilterChips
            label="Filter by decision"
            options={options}
            value={filter}
            onChange={(value) => {
              setFilter(value);
              setActivePreset(null);
            }}
          />
          <div className="flex flex-wrap items-center gap-2">
            <MenuSelect
              label="Outcome"
              value={outcome}
              onChange={(value) => {
                setOutcome(value);
                setActivePreset(null);
              }}
              options={OUTCOME_GROUP_OPTIONS}
              align="right"
            />
            <MenuSelect
              label="Sort"
              value={sort}
              onChange={(value) => {
                setSort(value);
                setActivePreset(null);
              }}
              options={TX_SORT_OPTIONS}
              align="right"
            />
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
                setActivePreset(null);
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

      {!loading && !loadFailure && hasUnknownSettlement ? (
        <StatePanel
          kind="unknown_settlement"
          title="Settlement status is unknown"
          description="We could not confirm final settlement yet. Check receipt evidence and retry only if needed."
        />
      ) : null}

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
                  setActivePreset(null);
                }}
              >
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="space-y-4">
          {visible.map((tx) => (
            <RequestRow
              key={tx.id}
              tx={tx}
              variant="openable"
              selected={openId === tx.id}
              onOpen={(trigger) => {
                triggerRef.current = trigger;
                setOpenId(tx.id);
              }}
            />
          ))}
        </ul>
      )}

      {openTx ? (
        <PaymentDrawer key={openTx.id} tx={openTx} api={api} live={live} onClose={() => setOpenId(null)} />
      ) : null}
    </section>
  );
}
