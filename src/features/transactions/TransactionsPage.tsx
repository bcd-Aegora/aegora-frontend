"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Button,
  EmptyState,
  Field,
  FilterChips,
  FilterResultStrip,
  MenuSelect,
  Notice,
  PageHeader,
  StatePanel,
  StatusBadge,
  type FilterOption,
  Term,
} from "@/components/ui";
import { useApprovals } from "@/features/approvals/approvalsStore";
import { forgetLegacyDemoModes } from "@/features/dashboard/legacyDemoMode";
import { TestPaymentLink } from "@/features/dashboard/TestPaymentLink";
import type { SessionRole } from "@/lib/auth/types";
import { ApiClient } from "@/lib/api/client";
import { describeApiError, type ApiFailure } from "@/lib/api/describeApiError";
import type { Decision } from "@/lib/domain/decision";
import { filterTransactions, OUTCOME_GROUP_OPTIONS, type OutcomeGroup } from "./filterTransactions";
import { downloadTextFile, transactionsToCsv, transactionsToJson } from "./exportTransactions";
import { mapApiTransactions } from "./mapTransactions";
import { INITIAL_TRANSACTIONS } from "./mockTransactions";
import { getJourneyStage, UNKNOWN_SETTLEMENT_NOTICE } from "./journeyState";
import { withApproval } from "./outcome";
import { PaymentDrawer } from "./PaymentDrawer";
import { RequestRow } from "./RequestRow";
import { sortTransactions, TX_SORT_OPTIONS, type TxSort } from "./sortTransactions";
import { TransactionsSummary } from "./TransactionsSummary";
import type { Transaction } from "./types";
import { applyTxPreset, TX_VIEW_PRESET_LABELS, type TxViewPreset } from "./viewPresets";

type Filter = Decision | "UNKNOWN" | "ALL";

export function TransactionsPage({
  initialOpenId,
  initialQuery,
  workspaceId = "ws_demo",
  role = "owner",
}: {
  initialOpenId?: string;
  initialQuery?: string;
  workspaceId?: string;
  role?: SessionRole;
}) {
  const approvals = useApprovals();
  const api = useMemo(() => new ApiClient({ workspaceId }), [workspaceId]);
  const configured = api.isConfigured();
  // Sample data only when no API is configured. A live workspace always shows its real records.
  const live = configured;
  useEffect(() => {
    forgetLegacyDemoModes(workspaceId);
  }, [workspaceId]);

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

  useEffect(() => {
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
  }, [api, live, reloadKey, initialOpenId]);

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
  const hasUnknownSettlement = visible.some((tx) => getJourneyStage(tx) === "UNKNOWN_SETTLEMENT");
  const linkMissing =
    Boolean(initialOpenId) &&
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
          {(Object.keys(TX_VIEW_PRESET_LABELS) as TxViewPreset[]).map((preset) => (
            <Button key={preset} variant="secondary" onClick={() => selectPreset(preset)}>
              {TX_VIEW_PRESET_LABELS[preset]}
            </Button>
          ))}
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              disabled={visible.length === 0}
              onClick={() =>
                downloadTextFile(
                  `aegora-payments-${workspaceId}.csv`,
                  transactionsToCsv(visible),
                  "text/csv;charset=utf-8",
                )
              }
            >
              Export CSV
            </Button>
            <Button
              variant="secondary"
              disabled={visible.length === 0}
              onClick={() =>
                downloadTextFile(
                  `aegora-payments-${workspaceId}.json`,
                  transactionsToJson(visible),
                  "application/json;charset=utf-8",
                )
              }
            >
              Export JSON
            </Button>
          </div>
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
        <FilterResultStrip
          shown={visible.length}
          total={transactions.length}
          chips={[
            ...(query.trim() ? [{ id: "search", label: `Search: ${query.trim()}` }] : []),
            ...(filter !== "ALL" ? [{ id: "decision", label: filter }] : []),
            ...(outcome !== "ALL" ? [{ id: "outcome", label: outcome }] : []),
            ...(activePreset
              ? [{ id: "preset", label: TX_VIEW_PRESET_LABELS[activePreset] }]
              : []),
          ]}
          onClear={() => {
            setFilter("ALL");
            setQuery("");
            setOutcome("ALL");
            setSort("NEWEST");
            setActivePreset(null);
          }}
        />
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {visible.length} of {transactions.length} payments shown
      </p>

      {!loading && !loadFailure && hasUnknownSettlement ? (
        <StatePanel
          kind="unknown_settlement"
          title={UNKNOWN_SETTLEMENT_NOTICE.title}
          description={UNKNOWN_SETTLEMENT_NOTICE.description}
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
                ? "Every payment an agent asks for is recorded here with its decision (allowed, held for review or blocked) and whether it settled."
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
            ) : live ? (
              <TestPaymentLink role={role} />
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
