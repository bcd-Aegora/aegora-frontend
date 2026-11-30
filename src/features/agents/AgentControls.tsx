"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { Button, Card, SectionHeading } from "@/components/ui";
import { FreezeAgentControl } from "@/features/incidents/FreezeAgentControl";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import { revokeConsequences, type RevokeContext } from "./revokeDialog";
import type { Agent, AgentStatus } from "./types";

type Props = {
  agent: Agent;
  role: SessionRole;
  workspaceId: string;
  busy: boolean;
  confirming: boolean;
  /** Extra facts for the revoke confirmation, e.g. the active policy version. */
  context?: RevokeContext;
  onSetStatus: (status: AgentStatus) => void;
  onAskRevoke: () => void;
  onCancelRevoke: () => void;
};

function Control({ title, effect, children }: { title: string; effect: string; children: ReactNode }) {
  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 md:px-5 md:py-0 md:first:pl-0 md:last:pr-0">
      <div>
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        <p className="mt-1 text-sm leading-relaxed text-brand-muted">{effect}</p>
      </div>
      <div className="mt-auto">{children}</div>
    </li>
  );
}

/**
 * The three ways to stop an agent, side by side so the difference is read before one is chosen:
 * pause (a break), freeze (an emergency, on record) and revoke (final).
 */
export function AgentControls({
  agent,
  role,
  workspaceId,
  busy,
  confirming,
  context,
  onSetStatus,
  onAskRevoke,
  onCancelRevoke,
}: Props) {
  const keepRef = useRef<HTMLButtonElement>(null);
  const revokeRef = useRef<HTMLButtonElement>(null);
  const wasConfirming = useRef(false);

  // Focus follows the confirmation: land on the safe choice ("Keep it"), then give focus back
  // to the Revoke button when it closes without revoking.
  useEffect(() => {
    if (confirming) {
      keepRef.current?.focus();
    } else if (wasConfirming.current && agent.status !== "REVOKED") {
      revokeRef.current?.focus();
    }
    wasConfirming.current = confirming;
  }, [confirming, agent.status]);

  if (agent.status === "REVOKED") return null;

  const canLifecycle = can(role, WorkspacePermissions.AGENTS_LIFECYCLE);
  const canFreeze = can(role, WorkspacePermissions.INCIDENTS_WRITE);
  const paused = agent.status === "PAUSED";
  const target: AgentStatus = paused ? "ACTIVE" : "PAUSED";
  const ownersOnly = <p className="text-sm text-brand-muted">Only owners can do this.</p>;

  return (
    <Card className="space-y-4">
      <SectionHeading title="Controls" hint="Choose by how serious it is. Payments already settled are never reversed." />
      <ul className="grid divide-y divide-ink/10 md:grid-cols-3 md:divide-x md:divide-y-0">
        <Control
          title={paused ? "Resume" : "Pause"}
          effect={
            paused
              ? "Let it ask to pay again. Each request is still checked against its rules."
              : "A break. New requests are refused until you resume. Reversible."
          }
        >
          {canLifecycle ? (
            <Button
              variant={paused ? "primary" : "secondary"}
              className="w-full md:w-auto"
              aria-label={`${paused ? "Resume" : "Pause"} ${agent.name}`}
              disabled={busy || confirming}
              onClick={() => onSetStatus(target)}
            >
              {busy && !confirming ? (paused ? "Resuming…" : "Pausing…") : paused ? "Resume agent" : "Pause agent"}
            </Button>
          ) : (
            ownersOnly
          )}
        </Control>

        <Control
          title="Freeze"
          effect="An emergency stop. Blocks new requests and records your reason, name and the time. Reversible."
        >
          <FreezeAgentControl agent={agent} role={role} workspaceId={workspaceId} />
          {!canFreeze ? <p className="text-sm text-brand-muted">Only owners and admins can freeze an agent.</p> : null}
        </Control>

        <Control title="Revoke" effect="The end of this agent. It can never ask to pay again. Cannot be undone.">
          {canLifecycle ? (
            <Button
              ref={revokeRef}
              variant="danger"
              className="w-full md:w-auto"
              aria-label={`Revoke ${agent.name}`}
              aria-expanded={confirming}
              disabled={busy || confirming}
              onClick={onAskRevoke}
            >
              Revoke agent…
            </Button>
          ) : (
            ownersOnly
          )}
        </Control>
      </ul>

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
          className="rounded-xl bg-bad-soft p-4 text-sm text-bad-ink"
        >
          <p className="font-semibold break-words">Revoke {agent.name}? This cannot be undone.</p>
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
              {busy ? "Revoking…" : "Yes, revoke it"}
            </Button>
          </div>
        </div>
      ) : null}
    </Card>
  );
}
