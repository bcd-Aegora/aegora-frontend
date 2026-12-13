"use client";

import Link from "@/components/ui/HardLink";
import { useEffect, useMemo, useState } from "react";
import {
  Button,
  ButtonLink,
  FigureStrip,
  Notice,
  PageHeader,
  SectionHeading,
  StatusBadge,
} from "@/components/ui";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { usePendingApprovalsState } from "@/features/approvals/approvalsStore";
import { mapApiAgent } from "@/features/agents/mapApiAgent";
import { INITIAL_AGENTS } from "@/features/agents/mockAgents";
import type { Agent } from "@/features/agents/types";
import { useIncidentsSnapshot } from "@/features/incidents/incidentsStore";
import { mapAgentPolicies } from "@/features/policies/mapApiPolicy";
import { INITIAL_POLICIES } from "@/features/policies/mockPolicies";
import type { AgentPolicy } from "@/features/policies/types";
import { mapCatalogToServices } from "@/features/providers/mapCatalog";
import { INITIAL_SERVICES } from "@/features/providers/mockProviders";
import type { Service } from "@/features/providers/types";
import { RecentRequests } from "@/features/transactions/RecentRequests";
import { mapApiTransactions } from "@/features/transactions/mapTransactions";
import { DEMO_DAY, INITIAL_TRANSACTIONS } from "@/features/transactions/mockTransactions";
import type { Transaction } from "@/features/transactions/types";
import { ApiClient } from "@/lib/api/client";
import { describeApiError, type ApiFailure } from "@/lib/api/describeApiError";
import type { SessionRole } from "@/lib/auth/types";
import { formatUtc, toNumber } from "@/lib/format";
import { ActivityChart, type ActivityPoint } from "./ActivityChart";
import { canClaimAllClear } from "./allClear";
import { buildAttention } from "./buildAttention";
import { canOpen } from "./canOpen";
import { FirstRunChecklist } from "./FirstRunChecklist";
import { firstRunComplete, firstRunSteps } from "./firstRunSteps";
import {
  countDecisions,
  decisionFigure,
  fromApiDecisionCounts,
  type DecisionCounts,
} from "./countDecisions";
import { providerReliability } from "./providerReliability";
import { formatTotals, sumByAsset } from "./sumByAsset";
import { topProvidersBySpend } from "./topProvidersBySpend";

const PANEL = "rounded-xl border border-ink/10 bg-white p-4 shadow-[0_1px_2px_#192b7814] sm:p-5";

function utcDay(iso = new Date().toISOString()): string {
  return iso.slice(0, 10);
}

type OverviewData = {
  agents: Agent[];
  transactions: Transaction[];
  services: Service[];
  policies: AgentPolicy[];
  policyFailures: number;
  /** Live mode only; null when the counts did not load. */
  decisionCounts: DecisionCounts | null;
  day: string;
  now: Date;
};

export function OverviewPage({
  workspaceId = "ws_demo",
  role = "owner",
}: {
  workspaceId?: string;
  role?: SessionRole;
}) {
  const approvals = usePendingApprovalsState();
  const { incidents, load: incidentsLoad } = useIncidentsSnapshot();
  const api = useMemo(() => new ApiClient({ workspaceId }), [workspaceId]);
  const live = api.isConfigured();

  const [data, setData] = useState<OverviewData | null>(
    live
      ? null
      : {
          agents: INITIAL_AGENTS,
          transactions: [...INITIAL_TRANSACTIONS],
          services: INITIAL_SERVICES,
          policies: INITIAL_POLICIES,
          policyFailures: 0,
          decisionCounts: null,
          day: DEMO_DAY,
          now: new Date(`${DEMO_DAY}T23:59:59Z`),
        },
  );
  const [loadFailure, setLoadFailure] = useState<ApiFailure | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!live) return;
    let cancelled = false;
    (async () => {
      setData(null);
      setLoadFailure(null);
      try {
        await api.bootstrapDemo();
        const day = utcDay();
        const [agentRows, providers, serviceRows, txs, receipts, decisionCounts] = await Promise.all([
          api.listAgents(),
          api.listProviders(),
          api.listServices(),
          api.listTransactions(),
          api.listReceipts(),
          // One figure must not take the page down: without it the strip shows a dash and a notice.
          api.getDecisionCounts(day).then(fromApiDecisionCounts, () => null),
        ]);
        const agents = agentRows.map(mapApiAgent);
        const transactions = mapApiTransactions({
          rows: txs,
          agents: agentRows,
          services: serviceRows,
          providers,
          receipts,
        });
        const services = mapCatalogToServices(providers, serviceRows);
        const settledPolicies = await Promise.allSettled(
          agentRows.map(async (row) => mapAgentPolicies(row, await api.listPolicies(row.id))),
        );
        // An agent with no policies maps to null: that loaded fine, it just has nothing to show.
        const policies = settledPolicies.flatMap((r) => (r.status === "fulfilled" && r.value ? [r.value] : []));
        const policyFailures = settledPolicies.filter((r) => r.status === "rejected").length;
        if (!cancelled) {
          setData({
            agents,
            transactions,
            services,
            policies,
            policyFailures,
            decisionCounts,
            day,
            now: new Date(),
          });
        }
      } catch (error) {
        if (!cancelled) {
          setLoadFailure(describeApiError(error, { mode: "loading", subject: "overview" }));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, live, reloadKey]);

  if (live && !data && !loadFailure) return <PageSkeleton />;

  if (loadFailure) {
    return (
      <Notice tone={loadFailure.tone}>
        {loadFailure.text}{" "}
        {loadFailure.retryable ? (
          <Button variant="secondary" onClick={() => setReloadKey((n) => n + 1)}>
            Retry
          </Button>
        ) : null}
      </Notice>
    );
  }

  if (!data) return <PageSkeleton />;

  const { agents, transactions, services, policies, policyFailures, day, now } = data;
  const today = transactions.filter((tx) => tx.requestedAt.startsWith(day));
  const decisionToday = live ? data.decisionCounts : countDecisions(today);
  const settled = today.filter((tx) => tx.outcome === "SETTLED");
  const settledTotals = sumByAsset(settled);

  // Zero is only worded in an asset the workspace has actually used; with no ledger rows, "—".
  const latestRow = transactions.reduce<Transaction | null>(
    (best, tx) => (!best || tx.requestedAt > best.requestedAt ? tx : best),
    null,
  );
  const todayOldestFirst = [...today].sort((a, b) => a.requestedAt.localeCompare(b.requestedAt));
  const latest = todayOldestFirst[todayOldestFirst.length - 1];
  // One axis holds one asset: different denominations are never compared bar to bar.
  const chartAsset = latest?.asset ?? "";
  const points: ActivityPoint[] = todayOldestFirst
    .filter((tx) => tx.asset === chartAsset)
    .map((tx) => ({
      id: tx.id,
      at: tx.requestedAt,
      amount: toNumber(tx.amount),
      decision: tx.decision,
      label: `${tx.agentName} to ${tx.providerName}`,
    }));
  const otherAssetCount = today.length - points.length;
  const chartNoun = live ? "payment" : "request";

  const attention = buildAttention({
    now,
    day,
    agents,
    pendingCount: canOpen(role, "/approvals") && approvals.ready ? approvals.pending.length : 0,
    agentIncidents: incidents
      .filter((i) => i.status === "ACTIVE" && i.agentId !== null)
      .map((i) => ({ id: i.id, agentId: i.agentId as string, summary: i.summary })),
    degradedProviders: [
      ...new Set(
        services
          .filter((s) => s.health !== "HEALTHY" || s.apiStatus === "PAUSED")
          .map((s) => s.providerName),
      ),
    ],
    transactions,
    policies,
  });

  const agentsWithActivePolicy = policies.filter((p) => p.versions.some((v) => v.status === "ACTIVE")).length;
  const steps = firstRunSteps({
    agentCount: agents.length,
    agentsWithActivePolicy,
    policyLoadFailures: policyFailures,
    requestCount: transactions.length,
  });
  const canLink = (href: string) => canOpen(role, href);
  // A role without approvals:read cannot review the queue, so the queue is not part of "what needs you".
  const approvalsApplicable = canLink("/approvals");
  const approvalsKnown = approvalsApplicable && approvals.ready;
  const incidentsReady = incidentsLoad.status === "ready";
  const incidentsFailed = incidentsLoad.status === "failed";
  const approvalsFailed = approvalsApplicable && approvals.failed;
  const allClear =
    attention.length === 0 &&
    canClaimAllClear({
      incidentsReady,
      approvalsReady: !approvalsApplicable || approvals.ready,
      ledgerReady: true,
      policyFailures,
    });
  const checking = !incidentsReady && !incidentsFailed;
  const activeAgents = agents.filter((a) => a.status === "ACTIVE").length;
  const activeIncidents = incidentsReady
    ? incidents.filter((i) => i.status === "ACTIVE").length
    : null;
  const reliability = providerReliability(services);
  const topProviders = topProvidersBySpend(transactions);
  const linkTo = (href: string) => (canLink(href) ? href : undefined);

  const header = (
    <PageHeader
      compact
      title="Overview"
      description="What needs you, and what your agents asked to pay today."
      actions={
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {latest ? (
            <span className="text-xs text-brand-muted tabular-nums">
              Latest {chartNoun} {formatUtc(latest.requestedAt)}
            </span>
          ) : null}
          <StatusBadge tone={live ? "success" : "neutral"}>
            {live ? "Live workspace data" : "Sample data · no funds sent"}
          </StatusBadge>
        </div>
      }
    />
  );

  // A new workspace sees the checklist and nothing else: no zeros, no empty chart.
  if (agents.length === 0) {
    return (
      <div className="space-y-7">
        {header}
        <FirstRunChecklist steps={steps} canLink={canLink} canInvite={role === "owner"} />
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {header}

      {attention.length > 0 ? (
        <section aria-labelledby="attention-title" className="rounded-xl border border-warn/40 bg-warn-soft/30">
          <h2
            id="attention-title"
            className="flex items-center gap-2 px-4 pt-4 font-display text-lg font-bold tracking-tight text-ink sm:px-5"
          >
            Needs attention
            <span className="rounded-full bg-warn-soft px-2 py-0.5 font-sans text-xs font-bold tracking-normal text-warn-ink tabular-nums">
              {attention.length}
              <span className="sr-only"> open</span>
            </span>
          </h2>
          <ul className="divide-y divide-warn/20">
            {attention.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
                <p className="min-w-0 flex-1 basis-64 text-sm leading-snug text-ink">{item.text}</p>
                {canLink(item.href) ? (
                  <ButtonLink
                    href={item.href}
                    variant={item.id === "approvals" ? "primary" : "secondary"}
                    aria-label={`${item.cta}: ${item.subject}`}
                  >
                    {item.cta}
                  </ButtonLink>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {allClear ? (
        <p className={`flex items-center gap-2.5 text-sm text-ink ${PANEL}`}>
          <svg
            viewBox="0 0 16 16"
            className="h-4 w-4 shrink-0 text-ok-ink"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3.5 8.5l3 3 6-7" />
          </svg>
          Nothing needs you right now.
        </p>
      ) : null}

      {attention.length === 0 && !allClear && checking && policyFailures === 0 && !approvalsFailed ? (
        <p className="text-sm text-brand-muted">Checking for anything that needs you…</p>
      ) : null}

      {incidentsFailed ? (
        <Notice tone="warning">
          Couldn&apos;t check for frozen agents, so this page can&apos;t say whether anything needs you. Reload to try
          again.
        </Notice>
      ) : null}

      {approvalsFailed ? (
        <Notice tone="warning">
          Couldn&apos;t check the approval queue, so this page can&apos;t say whether payments are waiting. Reload to
          try again.
        </Notice>
      ) : null}

      {policyFailures > 0 ? (
        <Notice tone="warning">
          Couldn&apos;t check budgets and expiry for {policyFailures} agent{policyFailures === 1 ? "" : "s"}.{" "}
          {attention.length > 0 ? "Other items above are still accurate." : "Other checks loaded."}
        </Notice>
      ) : null}

      {!firstRunComplete(steps) ? (
        <FirstRunChecklist steps={steps} canLink={canLink} canInvite={role === "owner"} />
      ) : null}

      <div className="space-y-2">
        <FigureStrip
          stacked
          items={[
            { label: "Active agents", value: activeAgents, href: linkTo("/agents") },
            {
              label: "Spent today",
              value: formatTotals(settledTotals, latestRow?.asset ?? null),
              href: linkTo("/transactions"),
            },
            {
              label: "Waiting for approval",
              value: approvalsKnown ? approvals.pending.length : "—",
              href: linkTo("/approvals"),
            },
            {
              label: "Active incidents",
              value: activeIncidents === null ? "—" : activeIncidents,
            },
            { ...decisionFigure(decisionToday), href: linkTo("/transactions") },
          ]}
        />
        {live && !decisionToday ? (
          <Notice tone="warning" className="flex flex-wrap items-center justify-between gap-3">
            <span>Couldn&apos;t load today&apos;s decision counts.</span>
            <Button variant="secondary" onClick={() => setReloadKey((n) => n + 1)}>
              Retry
            </Button>
          </Notice>
        ) : null}
      </div>

      {transactions.length > 0 ? (
        <section aria-label={`Today's ${chartNoun}s`} className={`space-y-4 ${PANEL}`}>
          <SectionHeading
            title={`Today's ${chartNoun}s`}
            hint={
              points.length > 0
                ? `Amount per ${chartNoun} in ${chartAsset}, oldest first.${
                    live ? " Blocked and unpaid requests are not plotted." : ""
                  }${otherAssetCount > 0 ? ` ${otherAssetCount} in other assets not plotted.` : ""}`
                : undefined
            }
          />
          {points.length > 0 ? (
            <ActivityChart points={points} asset={chartAsset} />
          ) : (
            <p className="text-sm text-brand-muted">No {chartNoun}s yet today (UTC).</p>
          )}
        </section>
      ) : null}

      <section aria-label="Recent requests" className={`space-y-2 ${PANEL}`}>
        <SectionHeading
          title="Recent requests"
          hint="Newest first. Unfinished or unconfirmed requests show how far they got."
          action={
            canLink("/transactions") ? (
              <Link
                href="/transactions"
                className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-indigo underline underline-offset-2"
              >
                All payments
              </Link>
            ) : null
          }
        />
        <RecentRequests transactions={transactions} limit={5} />
      </section>

      {topProviders.length > 0 || reliability.length > 0 ? (
        <div className="grid items-start gap-7 lg:grid-cols-2 lg:[&>:only-child]:col-span-2">
          {topProviders.length > 0 ? (
            <section aria-label="Top providers by spend" className={`space-y-3 ${PANEL}`}>
              <SectionHeading
                title="Top providers by spend"
                hint="All-time settled volume, not just today."
                action={
                  canLink("/transactions") ? (
                    <Link
                      href="/transactions"
                      className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-indigo underline underline-offset-2"
                    >
                      Payments
                    </Link>
                  ) : null
                }
              />
              <ul className="divide-y divide-ink/10">
                {topProviders.map((row) => (
                  <li
                    key={`${row.providerName}-${row.asset}`}
                    className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-ink">{row.providerName}</p>
                      <p className="text-xs text-brand-muted">
                        {row.settledCount} settled payment{row.settledCount === 1 ? "" : "s"}
                      </p>
                    </div>
                    <p className="tabular-nums font-semibold text-ink">{row.formattedTotal}</p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {reliability.length > 0 ? (
            <section aria-label="Provider reliability" className={`space-y-3 ${PANEL}`}>
              <SectionHeading
                title="Provider reliability"
                hint="Workspace catalog settle success. Not an external KYC claim."
                action={
                  canLink("/services") ? (
                    <Link
                      href="/services"
                      className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-indigo underline underline-offset-2"
                    >
                      Services
                    </Link>
                  ) : null
                }
              />
              <ul className="divide-y divide-ink/10">
                {reliability.map((row) => (
                  <li
                    key={row.providerName}
                    className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-ink">{row.providerName}</p>
                      <p className="text-xs text-brand-muted">
                        {row.serviceCount} service{row.serviceCount === 1 ? "" : "s"} · {row.settled}{" "}
                        settled · {row.failed} failed
                        {row.needsAttention ? " · needs attention" : ""}
                      </p>
                    </div>
                    <p className="tabular-nums font-semibold text-ink">{row.successRate}</p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
