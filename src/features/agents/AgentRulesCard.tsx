import { ButtonLink, Card, Facts, Notice, SectionHeading, StatusBadge } from "@/components/ui";
import type { ApprovalRequest } from "@/features/approvals/types";
import { ruleFacts } from "@/features/policies/policyDraft";
import type { AgentPolicy } from "@/features/policies/types";
import type { Transaction } from "@/features/transactions/types";
import { formatUtc, shortHash } from "@/lib/format";
import { activeRules } from "./agentRules";
import { AgentSpend } from "./AgentSpend";
import { awaitingFor, readyPending } from "./pendingApprovals";
import type { Agent } from "./types";

type Props = {
  agent: Agent;
  policy: AgentPolicy | null;
  transactions: readonly Transaction[];
  day: string;
  /** Approvals the console has loaded, so the panel can state what is still waiting. */
  approvals: readonly ApprovalRequest[];
  canRead: boolean;
  canWrite: boolean;
};

/** The limits that matter most come first; the rest of the policy and its history fold away. */
const HEADLINE_FACTS = 4;

function Disclosure({ summary, children }: { summary: string; children: React.ReactNode }) {
  return (
    <details className="group border-t border-ink/10 pt-1">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-md text-sm font-semibold text-brand-indigo">
        <span aria-hidden="true" className="transition-transform duration-150 group-open:rotate-90">
          ›
        </span>
        {summary}
      </summary>
      <div className="space-y-3 pt-2 pb-1">{children}</div>
    </details>
  );
}

/** What this agent may spend, how much of today is used, and which version says so. */
export function AgentRulesCard({ agent, policy, transactions, day, approvals, canRead, canWrite }: Props) {
  const current = activeRules(policy);
  const history = policy?.versions ?? [];
  const revoked = agent.status === "REVOKED";
  const awaiting = current ? awaitingFor(readyPending(approvals), agent.id, current.rules.asset) : null;
  const rulesHref = `/policies?agent=${encodeURIComponent(agent.id)}`;
  const facts = current ? ruleFacts(current.rules) : [];
  // The spend panel above states the daily budget, so the rules list leaves it out.
  const listed = facts.filter((fact) => fact.key !== "dailyBudget");
  const headline = listed.slice(0, HEADLINE_FACTS);
  const rest = listed.slice(HEADLINE_FACTS);

  return (
    <Card className="space-y-5">
      <SectionHeading
        title="Spending rules"
        hint={
          current
            ? `Version ${current.version}, published ${formatUtc(current.publishedAt)} by ${current.publishedBy}.`
            : undefined
        }
        action={
          current && canWrite && !revoked ? (
            <ButtonLink href={rulesHref} variant="secondary">
              Edit rules
            </ButtonLink>
          ) : undefined
        }
      />

      {!canRead ? (
        <Notice tone="warning">Your role cannot read policies, so the rules are hidden. The backend still applies them.</Notice>
      ) : current ? (
        <>
          {revoked ? (
            <p className="text-sm text-brand-muted">A revoked agent has no budget to spend.</p>
          ) : (
            <AgentSpend
              agentId={agent.id}
              agentName={agent.name}
              rules={current.rules}
              transactions={transactions}
              day={day}
              awaiting={awaiting}
            />
          )}
          <Facts columns={3} items={headline} />
          <div>
            <Disclosure summary="All rules">
              <Facts columns={3} items={rest} />
              <p className="text-xs text-brand-muted">
                Policy hash <code className="font-mono">{shortHash(current.hash)}</code>
                {current.anchored ? " · committed on-chain as evidence" : " · not yet committed on-chain"}
              </p>
            </Disclosure>
          </div>
        </>
      ) : (
        // The setup guide above carries the explanation and the action, so this stays to one line.
        <p className="text-sm leading-relaxed text-brand-muted">
          {revoked
            ? "No rules are in force. This agent is revoked, so they can no longer be changed."
            : "None yet. Without rules this agent has no budget."}
        </p>
      )}

      {canRead && history.length > (current ? 1 : 0) ? (
        <Disclosure summary={`Version history (${history.length})`}>
          <p className="text-xs text-brand-muted">
            Versions are immutable. Each decision keeps citing the version that made it.
          </p>
          <ol className="divide-y divide-ink/5">
            {history.map((version) => (
              <li key={version.version} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                <span className="font-display text-base font-semibold tabular-nums">v{version.version}</span>
                <StatusBadge
                  tone={version.status === "ACTIVE" ? "success" : version.status === "RETIRED" ? "danger" : "neutral"}
                >
                  {version.status === "ACTIVE" ? "Active" : version.status === "RETIRED" ? "Retired" : "Superseded"}
                </StatusBadge>
                <span className="min-w-0 flex-1 text-sm text-brand-muted">
                  {formatUtc(version.publishedAt)} · {version.publishedBy}
                </span>
                <code className="font-mono text-xs text-brand-muted">{shortHash(version.hash)}</code>
              </li>
            ))}
          </ol>
        </Disclosure>
      ) : null}
    </Card>
  );
}
