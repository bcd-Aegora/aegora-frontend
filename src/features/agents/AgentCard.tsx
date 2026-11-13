"use client";

import Link from "next/link";
import { Facts, StatusBadge } from "@/components/ui";
import { AgentActions } from "./AgentActions";
import { AgentSeal } from "./AgentSeal";
import { AgentSpend } from "./AgentSpend";
import { CopyId } from "./CopyId";
import { STATUS_EFFECT, STATUS_LABEL, STATUS_TONE } from "./statusStyles";
import type { Agent, AgentStatus } from "./types";

/** Fixed locale + UTC so server and browser render identical text (no hydration mismatch). */
function formatUpdated(iso: string): string {
  return `${new Date(iso).toLocaleString("en-US", {
    timeZone: "UTC",
    dateStyle: "medium",
    timeStyle: "short",
  })} UTC`;
}

type Props = {
  agent: Agent;
  /** Briefly ring the card right after it is created so the eye finds it. */
  highlight?: boolean;
  confirming: boolean;
  busy: boolean;
  /** When true, hide demo budget mocks until the detail page loads the ledger. */
  live?: boolean;
  /** UX only — backend still enforces agents:lifecycle. */
  canLifecycle?: boolean;
  onSetStatus: (status: AgentStatus) => void;
  onAskRevoke: () => void;
  onCancelRevoke: () => void;
};

/** Active ⇄ Paused → Revoked. A small footer caption: pausing is reversible, revoking is not. */
function LifecycleTrack({ status }: { status: AgentStatus }) {
  const step = (key: AgentStatus, label: string) => (
    <li
      aria-current={status === key ? "step" : undefined}
      className={`rounded-full px-2 py-0.5 ${
        status === key ? "bg-brand-indigo font-semibold text-white" : "text-brand-muted"
      }`}
    >
      {label}
    </li>
  );
  return (
    <ol
      aria-label="Agent lifecycle: active and paused can swap freely; revoked is final"
      className="inline-flex flex-wrap items-center gap-1 self-start rounded-full border border-ink/5 bg-white/60 p-0.5 text-[0.7rem]"
    >
      {step("ACTIVE", "Active")}
      <li aria-hidden="true" className="text-brand-muted">⇄</li>
      {step("PAUSED", "Paused")}
      <li aria-hidden="true" className="text-brand-muted">→</li>
      {step("REVOKED", "Revoked · final")}
    </ol>
  );
}

/** One agent as a credential card: identity, what its status means, facts, budget, actions. */
export function AgentCard({
  agent,
  highlight = false,
  confirming,
  busy,
  live = false,
  canLifecycle = true,
  onSetStatus,
  onAskRevoke,
  onCancelRevoke,
}: Props) {
  const isRevoked = agent.status === "REVOKED";

  return (
    <article
      aria-label={agent.name}
      data-status={agent.status}
      className={`agent-card lift ${highlight ? "agent-new" : ""} flex h-full w-full min-w-0 flex-col gap-5 overflow-hidden rounded-[1.5rem] p-5 sm:p-6`}
    >
      <header className="flex min-w-0 items-start gap-4">
        <AgentSeal name={agent.name} status={agent.status} size="xl" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h2 className="min-w-0 font-display text-2xl leading-tight font-semibold tracking-tight break-words">
              <Link
                href={`/agents/${agent.id}`}
                className="rounded-md transition-colors hover:text-brand-indigo focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {agent.name}
              </Link>
            </h2>
            <span className="shrink-0 pt-1">
              <StatusBadge tone={STATUS_TONE[agent.status]}>{STATUS_LABEL[agent.status]}</StatusBadge>
            </span>
          </div>
          <div className="-ml-1.5 mt-0.5">
            <CopyId id={agent.id} />
          </div>
        </div>
      </header>

      <p className="text-sm leading-relaxed text-brand-muted">{STATUS_EFFECT[agent.status]}</p>

      <div className="space-y-4 border-t border-ink/5 pt-5">
        <Facts
          items={[
            { label: "Wallet", value: agent.walletLabel },
            { label: "Network", value: agent.network },
          ]}
        />
        <p className="text-xs text-brand-muted">
          Last changed{" "}
          <time dateTime={agent.updatedAt} className="font-semibold whitespace-nowrap text-ink tabular-nums">
            {formatUpdated(agent.updatedAt)}
          </time>
        </p>
      </div>

      {!isRevoked ? (
        <AgentSpend agentId={agent.id} agentName={agent.name} ledger={live ? null : undefined} />
      ) : null}

      <footer className="mt-auto flex flex-col gap-3">
        <AgentActions
          agent={agent}
          busy={busy}
          confirming={confirming}
          canLifecycle={canLifecycle}
          onSetStatus={onSetStatus}
          onAskRevoke={onAskRevoke}
          onCancelRevoke={onCancelRevoke}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <LifecycleTrack status={agent.status} />
          <Link
            href={`/agents/${agent.id}`}
            aria-label={`View details for ${agent.name}`}
            className="inline-flex min-h-9 items-center gap-1 rounded-md text-sm font-semibold text-brand-indigo underline-offset-4 hover:underline"
          >
            View details <span aria-hidden="true">→</span>
          </Link>
        </div>
      </footer>
    </article>
  );
}
