"use client";

import Link from "next/link";
import { Card, DecisionBadge, Meter, PageHeader, SectionHeading, Stat, StatusBadge } from "@/components/ui";
import { INITIAL_AGENTS } from "@/features/agents/mockAgents";
import { usePendingApprovals } from "@/features/approvals/approvalsStore";
import { INITIAL_POLICIES } from "@/features/policies/mockPolicies";
import { INITIAL_SERVICES } from "@/features/providers/mockProviders";
import { INITIAL_TRANSACTIONS } from "@/features/transactions/mockTransactions";
import { OUTCOME_LABEL, OUTCOME_TONE } from "@/features/transactions/outcome";
import { DECISION_META, type Decision } from "@/lib/domain/decision";
import { formatAmount, formatUtc, toNumber } from "@/lib/format";

/** The demo "today". Fixed so server and browser render identical text. */
const DEMO_DAY = "2026-11-04";
const DECISIONS: readonly Decision[] = ["ALLOW", "REVIEW", "BLOCK"];

export function OverviewPage() {
  const pending = usePendingApprovals();

  const today = INITIAL_TRANSACTIONS.filter((tx) => tx.requestedAt.startsWith(DEMO_DAY));
  const settled = today.filter((tx) => tx.outcome === "SETTLED");
  const spent = settled.reduce((sum, tx) => sum + toNumber(tx.amount), 0);
  const budget = INITIAL_POLICIES[0].versions[0].rules;
  const decisionCount = (decision: Decision) => today.filter((tx) => tx.decision === decision).length;

  const activeAgents = INITIAL_AGENTS.filter((a) => a.status === "ACTIVE").length;
  const pausedAgents = INITIAL_AGENTS.filter((a) => a.status === "PAUSED");
  const degraded = [...new Set(INITIAL_SERVICES.filter((s) => s.health !== "HEALTHY").map((s) => s.providerName))];

  const attention: { id: string; tone: "warning" | "danger"; text: string; href: string; cta: string }[] = [];
  if (pending.length > 0) {
    attention.push({
      id: "approvals",
      tone: "warning",
      text: `${pending.length} payment${pending.length === 1 ? " is" : "s are"} waiting for a decision. Nothing settles until someone reviews.`,
      href: "/approvals",
      cta: "Review now",
    });
  }
  pausedAgents.forEach((agent) =>
    attention.push({
      id: agent.id,
      tone: "warning",
      text: `${agent.name} is paused. Its payment requests fail closed.`,
      href: "/agents",
      cta: "Open agents",
    }),
  );
  degraded.forEach((name) =>
    attention.push({
      id: name,
      tone: "warning",
      text: `${name} is degraded. Payments may be slow or fail.`,
      href: "/trust",
      cta: "See reliability",
    }),
  );

  return (
    <section className="space-y-8">
      <PageHeader
        title="Overview"
        description="Agents propose payments. Aegora decides."
        eyebrow={<StatusBadge tone="neutral">Illustrative demo data</StatusBadge>}
        actions={
          <Link
            href="/approvals"
            className="inline-flex min-h-11 items-center rounded-lg bg-brand-indigo px-4 text-sm font-semibold text-white transition hover:bg-brand-indigo-hover"
          >
            {pending.length > 0 ? `Review ${pending.length} waiting` : "Open approvals"}
          </Link>
        }
      />

      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <li>
          <Stat label="Active agents" value={activeAgents} hint={`${INITIAL_AGENTS.length} registered`} href="/agents" />
        </li>
        <li>
          <Stat
            label="Spent today"
            value={formatAmount(spent.toFixed(2), "USDC")}
            hint={`${settled.length} settled payments`}
            href="/transactions"
          />
        </li>
        <li>
          <Stat
            label="Waiting for approval"
            value={pending.length}
            hint={pending.length === 0 ? "Queue is clear" : "Nothing settles until reviewed"}
            href="/approvals"
            attention={pending.length > 0}
          />
        </li>
        <li>
          <Stat label="Requests today" value={today.length} hint="Every one got a decision" href="/transactions" />
        </li>
      </ul>

      {attention.length > 0 ? (
        <div className="space-y-3">
          <SectionHeading title="Needs attention" />
          <ul className="grid gap-2.5">
            {attention.map((item) => (
              <li key={item.id}>
                <Card tone="attention" className="!p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm">
                      <span aria-hidden="true" className="mr-2 text-warn">
                        ▲
                      </span>
                      {item.text}
                    </p>
                    <Link
                      href={item.href}
                      className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-indigo underline underline-offset-2"
                    >
                      {item.cta}
                    </Link>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-3">
          <SectionHeading
            title="Recent requests"
            action={
              <Link href="/transactions" className="text-sm font-semibold text-brand-indigo underline underline-offset-2">
                All transactions
              </Link>
            }
          />
          <Card className="!p-0">
            <ul className="divide-y divide-brand-indigo/10">
              {INITIAL_TRANSACTIONS.slice(0, 5).map((tx) => (
                <li key={tx.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold break-words">
                      {tx.agentName} → {tx.providerName}
                    </p>
                    <p className="text-xs text-brand-muted">
                      {tx.serviceName} · {formatUtc(tx.requestedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold tabular-nums">{formatAmount(tx.amount, tx.asset)}</span>
                    <DecisionBadge decision={tx.decision} />
                    <StatusBadge tone={OUTCOME_TONE[tx.outcome]}>{OUTCOME_LABEL[tx.outcome]}</StatusBadge>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="space-y-6">
          <div className="space-y-3">
            <SectionHeading title="Budget today" hint={`ResearchBot · policy v${INITIAL_POLICIES[0].versions[0].version}`} />
            <Card>
              <Meter
                label="Daily budget used"
                used={spent}
                limit={toNumber(budget.dailyBudget)}
                valueText={`${spent.toFixed(2)} of ${budget.dailyBudget} ${budget.asset}`}
              />
              <p className="mt-3 text-xs text-brand-muted">
                Limits are enforced by the backend. This bar only shows where you stand.
              </p>
            </Card>
          </div>

          <div className="space-y-3">
            <SectionHeading title="Decisions today" hint="Every request ends one of three ways." />
            <ul className="grid gap-2.5">
              {DECISIONS.map((decision) => (
                <li key={decision}>
                  <Card className="!p-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <DecisionBadge decision={decision} />
                      <strong className="font-display text-2xl tabular-nums">{decisionCount(decision)}</strong>
                    </div>
                    <p className="mt-1.5 text-xs text-brand-muted">{DECISION_META[decision].summary}</p>
                  </Card>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
