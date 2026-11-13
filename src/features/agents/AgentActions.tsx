// src/features/agents/AgentActions.tsx
"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui";
import { revokeConsequences, type RevokeContext } from "./revokeDialog";
import type { Agent, AgentStatus } from "./types";

const BUSY_LABEL: Record<AgentStatus, string> = {
  ACTIVE: "Resuming…",
  PAUSED: "Pausing…",
  REVOKED: "Revoking…",
};

type Props = {
  agent: Agent;
  busy: boolean;
  confirming: boolean;
  /** UX only — backend still enforces agents:lifecycle. */
  canLifecycle?: boolean;
  /** Extra facts for the revoke dialog, e.g. the active policy version. */
  context?: RevokeContext;
  onSetStatus: (status: AgentStatus) => void;
  onAskRevoke: () => void;
  onCancelRevoke: () => void;
};

/** Pause / resume / revoke controls and the revoke confirmation. Holds no state of its own. */
export function AgentActions({
  agent,
  busy,
  confirming,
  canLifecycle = true,
  context,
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

  if (agent.status === "REVOKED" || !canLifecycle) return null;

  // While a request is in flight only the current status is known, so infer the action's target.
  const pending: AgentStatus | null = busy ? (agent.status === "ACTIVE" ? "PAUSED" : "ACTIVE") : null;

  return (
    <>
      {confirming ? (
        <div
          role="alertdialog"
          aria-label={`Confirm revoking ${agent.name}`}
          onKeyDown={(event) => {
            if (event.key === "Escape" && !busy) {
              event.stopPropagation();
              onCancelRevoke();
            }
          }}
          className="rounded-xl border border-transparent bg-bad-soft p-4 text-sm text-bad-ink"
        >
          <p className="font-semibold">Revoke {agent.name}? This cannot be undone.</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {revokeConsequences(agent, context).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button ref={keepRef} variant="secondary" disabled={busy} onClick={onCancelRevoke}>
              Keep it
            </Button>
            <Button variant="dangerSolid" disabled={busy} onClick={() => onSetStatus("REVOKED")}>
              {busy ? BUSY_LABEL.REVOKED : `Yes, revoke ${agent.name}`}
            </Button>
          </div>
        </div>
      ) : (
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
      )}
    </>
  );
}
