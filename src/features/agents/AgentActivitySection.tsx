import { ButtonLink, Card, FigureStrip, SectionHeading } from "@/components/ui";
import { RequestRow } from "@/features/transactions/RequestRow";
import type { Transaction } from "@/features/transactions/types";
import type { ActivitySummary } from "./agentActivity";
import type { Agent } from "./types";

/** How many recent requests the page shows before pointing at the full ledger. */
const RECENT_LIMIT = 5;

type Props = {
  agent: Agent;
  /** Newest first. */
  requests: readonly Transaction[];
  summary: ActivitySummary;
  canSeePayments: boolean;
  canSeeApprovals: boolean;
};

/** What this agent has asked to pay, and whether anything is waiting on a person. */
export function AgentActivitySection({ agent, requests, summary, canSeePayments, canSeeApprovals }: Props) {
  const figures = [
    { label: "Requests", value: summary.total },
    { label: "Settled", value: summary.settled },
    { label: "Waiting", value: summary.waiting },
    { label: "Stopped", value: summary.stopped },
    ...(summary.unknown > 0 ? [{ label: "Unconfirmed", value: summary.unknown }] : []),
  ];

  return (
    <section aria-label="Activity" className="space-y-3">
      <SectionHeading
        title="Recent requests"
        hint={requests.length > 0 ? "Open one for its full evidence trail." : undefined}
        action={
          <div className="flex flex-wrap gap-2">
            {summary.waiting > 0 && canSeeApprovals ? (
              <ButtonLink href="/approvals">Review {summary.waiting} waiting</ButtonLink>
            ) : null}
            {requests.length > RECENT_LIMIT && canSeePayments ? (
              <ButtonLink href={`/transactions?q=${encodeURIComponent(agent.name)}`} variant="secondary">
                See all {requests.length}
              </ButtonLink>
            ) : null}
          </div>
        }
      />
      {requests.length === 0 ? (
        <Card>
          <p className="text-sm leading-relaxed text-brand-muted">
            {agent.status === "ACTIVE"
              ? "None yet. When this agent asks to pay, the request and its decision show up here."
              : "This agent has not asked to pay, and it cannot while it is not active."}
          </p>
        </Card>
      ) : (
        <>
          <FigureStrip items={figures} />
          <Card className="!p-2 sm:!p-3">
            <ul className="divide-y divide-ink/5">
              {requests.slice(0, RECENT_LIMIT).map((tx) => (
                <RequestRow key={tx.id} tx={tx} variant="compact" />
              ))}
            </ul>
          </Card>
        </>
      )}
    </section>
  );
}
