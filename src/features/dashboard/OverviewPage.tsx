"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Button,
  Card,
  CountUp,
  EmptyState,
  Notice,
  SectionHeading,
  Sparkline,
  Stat,
  StatusBadge,
} from "@/components/ui";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { usePendingApprovals } from "@/features/approvals/approvalsStore";
import { mapApiAgent } from "@/features/agents/mapApiAgent";
import { INITIAL_AGENTS } from "@/features/agents/mockAgents";
import { STATUS_LABEL, STATUS_TONE } from "@/features/agents/statusStyles";
import type { Agent } from "@/features/agents/types";
import { asSentence } from "@/features/incidents/incidentRules";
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
import type { Decision } from "@/lib/domain/decision";
import { toNumber } from "@/lib/format";
import { ActivityChart, type ActivityPoint } from "./ActivityChart";
import { HowItWorks } from "./HowItWorks";
import { OverviewHero } from "./OverviewHero";
import { formatTotals, sumByAsset } from "./sumByAsset";

const step = (i: number) => ({ "--i": i }) as CSSProperties;

function utcDay(iso = new Date().toISOString()): string {
  return iso.slice(0, 10);
}

type OverviewData = {
  agents: Agent[];
  transactions: Transaction[];
  services: Service[];
  policy: AgentPolicy | null;
  day: string;
};

export function OverviewPage({ workspaceId = "ws_demo" }: { workspaceId?: string }) {
  const pending = usePendingApprovals();
  const { incidents } = useIncidentsSnapshot();
  const api = useMemo(() => new ApiClient({ workspaceId }), [workspaceId]);
  const live = api.isConfigured();

  const [data, setData] = useState<OverviewData | null>(
    live
      ? null
      : {
          agents: INITIAL_AGENTS,
          transactions: [...INITIAL_TRANSACTIONS],
          services: INITIAL_SERVICES,
          policy: INITIAL_POLICIES[0] ?? null,
          day: DEMO_DAY,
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
        const [agentRows, providers, serviceRows, txs, receipts] = await Promise.all([
          api.listAgents(),
          api.listProviders(),
          api.listServices(),
          api.listTransactions(),
          api.listReceipts(),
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
        let policy: AgentPolicy | null = null;
        const first = agentRows[0];
        if (first) {
          try {
            const policies = await api.listPolicies(first.id);
            policy = mapAgentPolicies(first, policies);
          } catch {
            policy = null;
          }
        }
        if (!cancelled) {
          setData({
            agents,
            transactions,
            services,
            policy,
            day: utcDay(),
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

  const { agents, transactions, services, policy, day } = data;
  const today = transactions.filter((tx) => tx.requestedAt.startsWith(day));
  const settled = today.filter((tx) => tx.outcome === "SETTLED");
  const settledTotals = sumByAsset(settled);
  const budget = policy?.versions[0]?.rules;
  const policySpent = budget
    ? settled
        .filter(
          (tx) =>
            (policy.agentId ? tx.agentId === policy.agentId : tx.agentName === policy.agentName) &&
            tx.asset === budget.asset &&
            tx.network === budget.network,
        )
        .reduce((sum, tx) => sum + toNumber(tx.amount), 0)
    : 0;
  const count = (decision: Decision) => today.filter((tx) => tx.decision === decision).length;
  const decisionCounts: Record<Decision, number> = {
    ALLOW: count("ALLOW"),
    REVIEW: count("REVIEW"),
    BLOCK: count("BLOCK"),
  };

  const points: ActivityPoint[] = [...today]
    .sort((a, b) => a.requestedAt.localeCompare(b.requestedAt))
    .map((tx) => ({
      id: tx.id,
      at: tx.requestedAt,
      amount: toNumber(tx.amount),
      decision: tx.decision,
      label: `${tx.agentName} to ${tx.providerName}`,
    }));
  const chartAsset = today[0]?.asset ?? budget?.asset ?? "USDC";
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

  const spendTrail = settled
    .filter((tx) => tx.asset === chartAsset)
    .sort((a, b) => a.requestedAt.localeCompare(b.requestedAt))
    .reduce<number[]>((trail, tx) => [...trail, (trail[trail.length - 1] ?? 0) + toNumber(tx.amount)], [0]);

  const spentByAgent = (agent: Agent) =>
    settled
      .filter(
        (tx) =>
          (tx.agentId ? tx.agentId === agent.id : tx.agentName === agent.name) &&
          tx.asset === chartAsset,
      )
      .reduce((sum, tx) => sum + toNumber(tx.amount), 0);
  const maxAgentSpend = Math.max(1, ...agents.map((a) => spentByAgent(a)));

  const activeAgents = agents.filter((a) => a.status === "ACTIVE").length;
  const pausedAgents = agents.filter((a) => a.status === "PAUSED");
  const degraded = [
    ...new Set(
      services
        .filter((s) => s.health !== "HEALTHY" || s.apiStatus === "PAUSED")
        .map((s) => s.providerName),
    ),
  ];

  const attention: { id: string; text: string; href: string; cta: string }[] = [];
  if (pending.length > 0) {
    attention.push({
      id: "approvals",
      text: `${pending.length} payment${pending.length === 1 ? " is" : "s are"} waiting for a decision. Nothing settles until someone reviews.`,
      href: "/approvals",
      cta: "Review now",
    });
  }
  const approvalItems = attention.length;
  incidents
    .filter((incident) => incident.status === "ACTIVE" && incident.agentId !== null)
    .forEach((incident) => {
      const name = agents.find((agent) => agent.id === incident.agentId)?.name ?? "An agent";
      attention.unshift({
        id: incident.id,
        text: `${name} is frozen: ${asSentence(incident.summary)} Its new payment requests are blocked.`,
        href: `/agents/${incident.agentId}`,
        cta: "Open agent",
      });
    });
  pausedAgents.forEach((agent) =>
    attention.push({
      id: agent.id,
      text: `${agent.name} is paused. Its payment requests fail closed.`,
      href: "/agents",
      cta: "Open agents",
    }),
  );
  degraded.forEach((name) =>
    attention.push({
      id: name,
      text: `${name} needs attention. Payments may be paused or fail.`,
      href: `/services?q=${encodeURIComponent(name)}`,
      cta: "Review in catalog",
    }),
  );

  return (
    <div className="console-overview space-y-9 sm:space-y-11">
      <OverviewHero
        pendingCount={pending.length}
        otherAttentionCount={attention.length - approvalItems}
        decisionCounts={decisionCounts}
        spent={policySpent}
        dailyBudget={budget ? toNumber(budget.dailyBudget) : 0}
        asset={budget?.asset ?? chartAsset}
        budgetLabel={
          policy && budget
            ? `Budget for ${policy.agentName}, policy v${policy.versions[0].version}. This bar only shows where you stand.`
            : "No active policy budget yet. Publish spending rules for an agent to track this bar."
        }
      />

      <div className="rise space-y-2" style={step(1)}>
        <p className="px-1 text-xs text-brand-muted tabular-nums">
          {asOf ? `As of ${asOf} UTC (latest request) · ` : ""}
          {live ? "Live workspace data" : "Sample data, no funds sent"}
        </p>
        <Card tone="featured" className="opal-edge !p-0">
          <ul className="grid grid-cols-2 divide-ink/5 max-lg:[&>li]:border-transparent max-lg:[&>li:nth-child(even)]:border-l max-lg:[&>li:nth-child(n+3)]:border-t lg:grid-cols-4 lg:divide-x">
            <li>
              <Stat
                bare
                label="Active agents"
                value={<CountUp value={activeAgents} />}
                hint={`${agents.length} registered`}
                href="/agents"
              />
            </li>
            <li>
              <Stat
                bare
                label="Spent today"
                value={
                  settledTotals.length <= 1 ? (
                    <>
                      <CountUp value={settledTotals[0]?.[1] ?? 0} decimals={2} />{" "}
                      <span className="text-base font-semibold text-brand-muted">
                        {settledTotals[0]?.[0] ?? chartAsset}
                      </span>
                    </>
                  ) : (
                    formatTotals(settledTotals, chartAsset)
                  )
                }
                hint={`${settled.length} settled payment${settled.length === 1 ? "" : "s"}`}
                trail={<Sparkline values={spendTrail} />}
                href="/transactions"
              />
            </li>
            <li>
              <Stat
                bare
                label="Waiting for approval"
                value={<CountUp value={pending.length} />}
                hint={pending.length === 0 ? "Queue is clear" : "Nothing settles until reviewed"}
                href="/approvals"
                attention={pending.length > 0}
              />
            </li>
            <li>
              <Stat
                bare
                label="Requests today"
                value={<CountUp value={today.length} />}
                hint={live ? "Settled ledger rows for today" : "Every one got a decision"}
                href="/transactions"
              />
            </li>
          </ul>
        </Card>
      </div>

      {attention.length > 0 ? (
        <div className="rise space-y-3" style={step(2)}>
          <SectionHeading
            title="Needs attention"
            hint="Things only a person can resolve."
            action={
              <span className="inline-flex items-center rounded-full bg-warn-soft px-2.5 py-1 text-xs font-bold text-warn-ink tabular-nums">
                {attention.length} open
              </span>
            }
          />
          <Card tone="attention" className="!p-0 overflow-hidden">
            <ul className="divide-y divide-ink/5">
              {attention.map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    className="attention-row group flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5 sm:px-5"
                  >
                    <span
                      aria-hidden="true"
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-warn-soft text-warn-ink shadow-[inset_0_1px_0_#ffffffb3]"
                    >
                      <svg
                        viewBox="0 0 16 16"
                        className="h-4 w-4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      >
                        <path d="M8 3.5v5.5M8 12v.01" />
                      </svg>
                    </span>
                    <p className="min-w-0 flex-1 basis-64 text-sm leading-snug">{item.text}</p>
                    <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white/80 px-3.5 text-sm font-semibold text-brand-indigo ring-1 ring-inset ring-transparent transition duration-200 ease-[var(--ease)] group-hover:bg-brand-indigo group-hover:text-white">
                      {item.cta}
                      <span
                        aria-hidden="true"
                        className="transition-transform duration-200 ease-[var(--ease)] group-hover:translate-x-0.5"
                      >
                        →
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      ) : null}

      {points.length > 0 ? (
        <div className="rise space-y-3" style={step(3)}>
          <SectionHeading
            title="Today's requests"
            hint="One bar per request. Height is the amount; each bar opens its audit trail."
          />
          <Card>
            <ActivityChart points={points} asset={chartAsset} />
          </Card>
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="rise space-y-3" style={step(4)}>
          <SectionHeading
            title="Recent requests"
            hint="The latest decisions, newest first."
            action={
              <Link
                href="/transactions"
                className="text-sm font-semibold text-brand-indigo underline underline-offset-2"
              >
                All payments
              </Link>
            }
          />
          <Card className="!p-0">
            <RecentRequests transactions={transactions} limit={5} />
          </Card>
        </div>

        <div className="rise space-y-3" style={step(5)}>
          <SectionHeading
            title="Your agents"
            hint="Who can ask to spend right now."
            action={
              <Link href="/agents" className="text-sm font-semibold text-brand-indigo underline underline-offset-2">
                Manage
              </Link>
            }
          />
          <Card className="!p-0">
            {agents.length === 0 ? (
              <EmptyState
                title="No agents yet"
                description="Create an agent on the Agents page. Until then, nothing can ask to pay."
              />
            ) : (
              <ul className="divide-y divide-ink/5">
                {agents.map((agent) => (
                  <li
                    key={agent.id}
                    className="space-y-2.5 px-4 py-3.5 transition-colors duration-200 hover:bg-white/60"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[linear-gradient(135deg,#ece5ff,#dff0ff)] font-display text-sm font-bold text-brand-indigo shadow-[inset_0_1px_0_#ffffffcc]"
                        >
                          {agent.name.slice(0, 1).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">{agent.name}</p>
                          <p className="truncate text-xs text-brand-muted">{agent.network}</p>
                        </div>
                      </div>
                      <StatusBadge tone={STATUS_TONE[agent.status]}>
                        {STATUS_LABEL[agent.status]}
                      </StatusBadge>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-brand-muted">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-brand-ice" aria-hidden="true">
                        <div
                          className="h-full rounded-full bg-brand-indigo"
                          style={{
                            width: `${Math.round((spentByAgent(agent) / maxAgentSpend) * 100)}%`,
                          }}
                        />
                      </div>
                      <span className="tabular-nums">
                        {formatTotals(
                          sumByAsset(
                            settled.filter((tx) =>
                              tx.agentId ? tx.agentId === agent.id : tx.agentName === agent.name,
                            ),
                          ),
                          chartAsset,
                        )}{" "}
                        settled today
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
      <HowItWorks />
    </div>
  );
}
