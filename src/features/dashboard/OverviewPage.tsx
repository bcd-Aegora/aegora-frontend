"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import { Card, CountUp, SectionHeading, Sparkline, Stat, StatusBadge, EmptyState } from "@/components/ui";
import { INITIAL_AGENTS } from "@/features/agents/mockAgents";
import { STATUS_LABEL, STATUS_TONE } from "@/features/agents/statusStyles";
import { usePendingApprovals } from "@/features/approvals/approvalsStore";
import { INITIAL_POLICIES } from "@/features/policies/mockPolicies";
import { INITIAL_SERVICES } from "@/features/providers/mockProviders";
import { DEMO_DAY, INITIAL_TRANSACTIONS } from "@/features/transactions/mockTransactions";
import { RecentRequests } from "@/features/transactions/RecentRequests";
import type { Decision } from "@/lib/domain/decision";
import { toNumber } from "@/lib/format";
import { ActivityChart, type ActivityPoint } from "./ActivityChart";
import { HowItWorks } from "./HowItWorks";
import { OverviewHero } from "./OverviewHero";
import { formatTotals, sumByAsset } from "./sumByAsset";

const step = (i: number) => ({ "--i": i }) as CSSProperties;

export function OverviewPage() {
  const pending = usePendingApprovals();

  const today = INITIAL_TRANSACTIONS.filter((tx) => tx.requestedAt.startsWith(DEMO_DAY));
  const settled = today.filter((tx) => tx.outcome === "SETTLED");
  const settledTotals = sumByAsset(settled);
  const policy = INITIAL_POLICIES[0];
  const budget = policy.versions[0].rules;
  // Match the budget's agent and denomination; workspace totals are a separate metric.
  const policySpent = settled
    .filter((tx) => tx.agentName === policy.agentName && tx.asset === budget.asset && tx.network === budget.network)
    .reduce((sum, tx) => sum + toNumber(tx.amount), 0);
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
  const chartAsset = today[0]?.asset ?? "USDC";

  // Running total of settled spend through the day, for the sparkline next to "Spent today".
  const spendTrail = settled
    .filter((tx) => tx.asset === chartAsset)
    .sort((a, b) => a.requestedAt.localeCompare(b.requestedAt))
    .reduce<number[]>((trail, tx) => [...trail, (trail[trail.length - 1] ?? 0) + toNumber(tx.amount)], [0]);
  // Bars compare one denomination only; the text beside each bar lists every asset.
  const spentByAgent = (name: string) =>
    settled
      .filter((tx) => tx.agentName === name && tx.asset === chartAsset)
      .reduce((sum, tx) => sum + toNumber(tx.amount), 0);
  const maxAgentSpend = Math.max(1, ...INITIAL_AGENTS.map((a) => spentByAgent(a.name)));

  const activeAgents = INITIAL_AGENTS.filter((a) => a.status === "ACTIVE").length;
  const pausedAgents = INITIAL_AGENTS.filter((a) => a.status === "PAUSED");
  const degraded = [...new Set(INITIAL_SERVICES.filter((s) => s.health !== "HEALTHY").map((s) => s.providerName))];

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
      text: `${name} is degraded. Payments may be slow or fail.`,
      href: "/trust",
      cta: "See reliability",
    }),
  );

  return (
    <div className="console-overview space-y-9 sm:space-y-11">
      <OverviewHero
        pendingCount={pending.length}
        otherAttentionCount={attention.length - approvalItems}
        decisionCounts={decisionCounts}
        spent={policySpent}
        dailyBudget={toNumber(budget.dailyBudget)}
        asset={budget.asset}
        budgetLabel={`Budget for ${policy.agentName}, policy v${policy.versions[0].version}. This bar only shows where you stand.`}
      />

      <div className="rise" style={step(1)}>
        <Card tone="featured" className="opal-edge !p-0">
          <ul className="grid grid-cols-2 divide-[#e4e8f4]/90 max-lg:[&>li]:border-[#e4e8f4]/90 max-lg:[&>li:nth-child(even)]:border-l max-lg:[&>li:nth-child(n+3)]:border-t lg:grid-cols-4 lg:divide-x">
            <li>
              <Stat bare label="Active agents" value={<CountUp value={activeAgents} />} hint={`${INITIAL_AGENTS.length} registered`} href="/agents" />
            </li>
            <li>
              <Stat
                bare
                label="Spent today"
                value={
                  settledTotals.length <= 1 ? (
                    <>
                      <CountUp value={settledTotals[0]?.[1] ?? 0} decimals={2} /> {settledTotals[0]?.[0] ?? chartAsset}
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
              <Stat bare label="Requests today" value={<CountUp value={today.length} />} hint="Every one got a decision" href="/transactions" />
            </li>
          </ul>
        </Card>
      </div>

      {points.length > 0 ? (
        <div className="rise space-y-3" style={step(2)}>
          <SectionHeading title="Today's requests" hint="One bar per request. Height is the amount; each bar opens its audit trail." />
          <Card>
            <ActivityChart points={points} asset={chartAsset} />
          </Card>
        </div>
      ) : null}

      {attention.length > 0 ? (
        <div className="rise space-y-3" style={step(2)}>
          <SectionHeading title="Needs attention" hint="Things only a person can resolve." />
          <Card tone="attention" className="!p-0">
            <ul className="divide-y divide-brand-indigo/10">
              {attention.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3">
                  <p className="text-sm">
                    <span aria-hidden="true" className="mr-2 text-warn">
                      ▲
                    </span>
                    {item.text}
                  </p>
                  <Link
                    href={item.href}
                    className="inline-flex min-h-10 items-center text-sm font-semibold text-brand-indigo underline underline-offset-2"
                  >
                    {item.cta}
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="rise space-y-3" style={step(3)}>
          <SectionHeading
            title="Recent requests"
            hint="The latest decisions, newest first."
            action={
              <Link href="/transactions" className="text-sm font-semibold text-brand-indigo underline underline-offset-2">
                All payments
              </Link>
            }
          />
          <Card className="!p-0">
            <RecentRequests transactions={INITIAL_TRANSACTIONS} limit={5} />
          </Card>
        </div>

        <div className="rise space-y-3" style={step(4)}>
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
            {INITIAL_AGENTS.length === 0 ? (
              <EmptyState title="No agents yet" description="Create an agent on the Agents page. Until then, nothing can ask to pay." />
            ) : (
            <ul className="divide-y divide-brand-indigo/10">
              {INITIAL_AGENTS.map((agent) => (
                <li key={agent.id} className="space-y-2 px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{agent.name}</p>
                      <p className="truncate text-xs text-brand-muted">{agent.network}</p>
                    </div>
                    <StatusBadge tone={STATUS_TONE[agent.status]}>{STATUS_LABEL[agent.status]}</StatusBadge>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-brand-muted">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-brand-ice" aria-hidden="true">
                      <div
                        className="h-full rounded-full bg-brand-indigo"
                        style={{ width: `${Math.round((spentByAgent(agent.name) / maxAgentSpend) * 100)}%` }}
                      />
                    </div>
                    <span className="tabular-nums">
                      {formatTotals(sumByAsset(settled.filter((tx) => tx.agentName === agent.name)), chartAsset)} settled today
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
