"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Facts, StatusBadge } from "@/components/ui";
import { AgentSeal } from "./AgentSeal";
import { AgentSpend } from "./AgentSpend";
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

const BUSY_LABEL: Record<AgentStatus, string> = {
  ACTIVE: "Resuming…",
  PAUSED: "Pausing…",
  REVOKED: "Revoking…",
};

type Props = {
  agent: Agent;
  /** Briefly ring the card right after it is created so the eye finds it. */
  highlight?: boolean;
  confirming: boolean;
  busy: boolean;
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
      className="inline-flex flex-wrap items-center gap-1 self-start rounded-full border border-brand-indigo/10 bg-white/60 p-0.5 text-[0.7rem]"
    >
      {step("ACTIVE", "Active")}
      <li aria-hidden="true" className="text-brand-muted">⇄</li>
      {step("PAUSED", "Paused")}
      <li aria-hidden="true" className="text-brand-muted">→</li>
      {step("REVOKED", "Revoked · final")}
    </ol>
  );
}

/** The agent ID is how support and the audit trail refer to it, so make it one tap to copy. */
function CopyId({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(id);
          setCopied(true);
        } catch {
          // Clipboard can be blocked (permissions, insecure origin). The ID stays selectable text.
        }
      }}
      aria-label={`Copy agent ID ${id}`}
      className="group inline-flex min-h-7 max-w-full items-center gap-1.5 rounded-md px-1.5 py-0.5 font-mono text-xs text-brand-muted transition hover:bg-brand-ice hover:text-brand-indigo"
    >
      <span className="truncate">{id}</span>
      <span aria-hidden="true" className="shrink-0 text-[0.7rem] font-sans font-semibold">
        {copied ? "Copied" : "Copy"}
      </span>
      <span role="status" className="sr-only">
        {copied ? "Agent ID copied" : ""}
      </span>
    </button>
  );
}

/** One agent as a credential card: identity, what its status means, facts, budget, actions. */
export function AgentCard({
  agent,
  highlight = false,
  confirming,
  busy,
  canLifecycle = true,
  onSetStatus,
  onAskRevoke,
  onCancelRevoke,
}: Props) {
  const keepRef = useRef<HTMLButtonElement>(null);
  const revokeRef = useRef<HTMLButtonElement>(null);
  const wasConfirming = useRef(false);

  // Focus follows the dialog: land on the safe choice ("Keep it"), then give focus back
  // to the Revoke button when the confirmation closes without revoking.
  useEffect(() => {
    if (confirming) {
      keepRef.current?.focus();
    } else if (wasConfirming.current && agent.status !== "REVOKED") {
      revokeRef.current?.focus();
    }
    wasConfirming.current = confirming;
  }, [confirming, agent.status]);

  const isRevoked = agent.status === "REVOKED";
  // While a request is in flight only the current status is known, so infer the action's target.
  const pending: AgentStatus | null = busy ? (agent.status === "ACTIVE" ? "PAUSED" : "ACTIVE") : null;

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
              {agent.name}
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

      <div className="space-y-4 border-t border-brand-indigo/10 pt-5">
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

      {!isRevoked ? <AgentSpend agentId={agent.id} agentName={agent.name} /> : null}

      {confirming ? (
        <div
          role="alertdialog"
          aria-label={`Confirm revoking ${agent.name}`}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.stopPropagation();
              onCancelRevoke();
            }
          }}
          className="rounded-xl border border-bad/30 bg-bad-soft p-4 text-sm text-bad-ink"
        >
          <p className="font-semibold">Revoke {agent.name}? This cannot be undone.</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              It will never be able to propose payments again, including from{" "}
              {agent.walletLabel.toLowerCase()} on {agent.network}.
            </li>
            <li>To use it again you would register a new agent.</li>
            <li>If you only need a break, pause it instead. Pausing is reversible.</li>
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button ref={keepRef} variant="secondary" onClick={onCancelRevoke}>
              Keep it
            </Button>
            <Button variant="dangerSolid" disabled={busy} onClick={() => onSetStatus("REVOKED")}>
              {busy ? BUSY_LABEL.REVOKED : `Yes, revoke ${agent.name}`}
            </Button>
          </div>
        </div>
      ) : null}

      <footer className="mt-auto flex flex-col gap-3">
        {!confirming && canLifecycle && !isRevoked ? (
          <div className="flex flex-wrap gap-2">
            {agent.status === "ACTIVE" ? (
              <Button
                variant="secondary"
                className="flex-1 sm:flex-none"
                aria-label={`Pause ${agent.name}`}
                disabled={busy}
                onClick={() => onSetStatus("PAUSED")}
              >
                {pending === "PAUSED" ? BUSY_LABEL.PAUSED : "Pause"}
              </Button>
            ) : null}
            {agent.status === "PAUSED" ? (
              <Button
                variant="secondary"
                className="flex-1 sm:flex-none"
                aria-label={`Resume ${agent.name}`}
                disabled={busy}
                onClick={() => onSetStatus("ACTIVE")}
              >
                {pending === "ACTIVE" ? BUSY_LABEL.ACTIVE : "Resume"}
              </Button>
            ) : null}
            <Button
              ref={revokeRef}
              variant="danger"
              className="flex-1 sm:flex-none"
              aria-label={`Revoke ${agent.name}`}
              disabled={busy}
              onClick={onAskRevoke}
            >
              Revoke…
            </Button>
          </div>
        ) : null}
        <LifecycleTrack status={agent.status} />
      </footer>
    </article>
  );
}
