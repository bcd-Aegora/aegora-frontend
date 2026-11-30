"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Button, FigureStrip, Notice, PageHeader, SectionHeading, StatusBadge } from "@/components/ui";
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
import { toNumber } from "@/lib/format";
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
import { formatTotals, sumByAsset } from "./sumByAsset";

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

  const points: ActivityPoint[] = [...today]
    .sort((a, b) => a.requestedAt.localeCompare(b.requestedAt))
    .map((tx) => ({
      id: tx.id,
      at: tx.requestedAt,
      amount: toNumber(tx.amount),
      decision: tx.decision,
      label: `${tx.agentName} to ${tx.providerName}`,
    }));
  const chartAsset = today[0]?.asset ?? "";
  // Zero is only worded in an asset the workspace has actually used; with no ledger rows, "—".
  const latestRow = transactions.reduce<Transaction | null>(
    (best, tx) => (!best || tx.requestedAt > best.requestedAt ? tx : best),
    null,
  );
  const latest = points[points.length - 1]?.at;
  const asOf = latest
    ? new Date(latest).toLocaleString("en-US", {
        timeZone: "UTC",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
    : null;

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

  const sourceBadge = (
    <StatusBadge tone={live ? "success" : "neutral"}>{live ? "Live workspace data" : "Sample data · no funds sent"}</StatusBadge>
  );

  // A new workspace sees the checklist and nothing else: no zeros, no empty chart.
  if (agents.length === 0) {
    return (
      <div className="space-y-8">
        <PageHeader title="Overview" description="What needs you, and what your agents asked to pay today." eyebrow={sourceBadge} />
        <FirstRunChecklist steps={steps} canLink={canLink} />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader title="Overview" description="What needs you, and what your agents asked to pay today." eyebrow={sourceBadge} />

      {asOf ? (
        <p className="text-xs text-brand-muted tabular-nums">
          As of {asOf} UTC (latest {live ? "payment" : "request"})
        </p>
      ) : null}

      {attention.length > 0 ? (
        <section className="space-y-3">
          <SectionHeading
            title="Needs attention"
            hint="Things only a person can resolve."
            action={
              <span className="inline-flex items-center rounded-full bg-warn-soft px-2.5 py-1 text-xs font-bold text-warn-ink tabular-nums">
                {attention.length} open
              </span>
            }
          />
          <ul className="divide-y divide-ink/5 rounded-xl border border-ink/10 bg-white shadow-[0_1px_2px_#192b7814]">
            {attention.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5">
                <span
                  aria-hidden="true"
                  className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-warn-soft text-xs font-bold text-warn-ink"
                >
                  !
                </span>
                <p className="min-w-0 flex-1 basis-64 text-sm leading-snug">{item.text}</p>
                {canLink(item.href) ? (
                  <Link
                    href={item.href}
                    aria-label={`${item.cta}: ${item.subject}`}
                    className="inline-flex min-h-9 items-center rounded-lg px-3 text-sm font-semibold text-brand-indigo underline underline-offset-2"
                  >
                    {item.cta}
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {allClear ? <p className="text-sm text-brand-muted">Nothing needs you right now.</p> : null}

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

      {live && !decisionToday ? (
        <Notice tone="warning">Couldn&apos;t load today&apos;s decision counts. Reload to try again.</Notice>
      ) : null}

      {policyFailures > 0 ? (
        <Notice tone="warning">
          Couldn&apos;t check budgets and expiry for {policyFailures} agent{policyFailures === 1 ? "" : "s"}.{" "}
          {attention.length > 0 ? "Other items above are still accurate." : "Other checks loaded."}
        </Notice>
      ) : null}

      <FigureStrip
        items={[
          { label: "Active agents", value: activeAgents },
          { label: "Spent today", value: formatTotals(settledTotals, latestRow?.asset ?? null) },
          { label: "Waiting for approval", value: approvalsKnown ? approvals.pending.length : "—" },
          decisionFigure(decisionToday),
        ]}
      />

      <section className="space-y-3 rounded-xl border border-ink/10 bg-white p-4 shadow-[0_1px_2px_#192b7814] sm:p-5">
        {points.length > 0 ? <ActivityChart points={points} asset={chartAsset} /> : null}
        {live && points.length > 0 ? (
          <p className="text-xs text-brand-muted">
            The chart shows payments only. Blocked and unpaid requests are not plotted.
          </p>
        ) : null}
        <SectionHeading
          title="Recent requests"
          hint="Newest first. Each row shows how far it got."
          action={
            canLink("/transactions") ? (
              <Link href="/transactions" className="text-sm font-semibold text-brand-indigo underline underline-offset-2">
                All payments
              </Link>
            ) : null
          }
        />
        <RecentRequests transactions={transactions} limit={5} />
      </section>

      {!firstRunComplete(steps) ? <FirstRunChecklist steps={steps} canLink={canLink} /> : null}
    </div>
  );
}
