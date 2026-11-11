import { Button, StatusBadge } from "@/components/ui";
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

type Props = {
  agent: Agent;
  confirming: boolean;
  busy: boolean;
  /** UX only — backend still enforces agents:lifecycle. */
  canLifecycle?: boolean;
  onSetStatus: (status: AgentStatus) => void;
  onAskRevoke: () => void;
  onCancelRevoke: () => void;
};

/** One agent: status, what that status means, pause / resume, and the two-step revoke. */
export function AgentCard({
  agent,
  confirming,
  busy,
  canLifecycle = true,
  onSetStatus,
  onAskRevoke,
  onCancelRevoke,
}: Props) {
  return (
    <>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-xl font-semibold tracking-tight break-words">{agent.name}</h2>
                          <StatusBadge tone={STATUS_TONE[agent.status]}>
                            {STATUS_LABEL[agent.status]}
                          </StatusBadge>
                        </div>
                        <p className="mt-1 text-sm text-brand-muted">{STATUS_EFFECT[agent.status]}</p>
                        <p className="mt-1.5 text-sm text-brand-muted">
                          {agent.walletLabel} · {agent.network}
                        </p>
                        <p className="mt-1 text-xs text-brand-muted">
                          Updated <time dateTime={agent.updatedAt}>{formatUpdated(agent.updatedAt)}</time>
                        </p>
                        {agent.status !== "REVOKED" ? (
                          <AgentSpend agentId={agent.id} agentName={agent.name} />
                        ) : null}
                      </div>
                      {!confirming && canLifecycle ? (
                        <div className="flex flex-wrap gap-2">
                          {agent.status === "ACTIVE" ? (
                            <Button
                              variant="secondary"
                              aria-label={`Pause ${agent.name}`}
                              disabled={busy}
                              onClick={() => onSetStatus("PAUSED")}
                            >
                              Pause
                            </Button>
                          ) : null}
                          {agent.status === "PAUSED" ? (
                            <Button
                              variant="secondary"
                              aria-label={`Resume ${agent.name}`}
                              disabled={busy}
                              onClick={() => onSetStatus("ACTIVE")}
                            >
                              Resume
                            </Button>
                          ) : null}
                          {agent.status !== "REVOKED" ? (
                            <Button
                              variant="danger"
                              aria-label={`Revoke ${agent.name}`}
                              disabled={busy}
                              onClick={onAskRevoke}
                            >
                              Revoke…
                            </Button>
                          ) : null}
                        </div>
                      ) : null}
                    </div>

                    {confirming ? (
                      <div
                        role="alertdialog"
                        aria-label={`Confirm revoking ${agent.name}`}
                        className="mt-4 rounded-lg border border-bad/30 bg-bad-soft p-3 text-sm text-bad-ink"
                      >
                        <p className="font-semibold">Revoke {agent.name}?</p>
                        <p className="mt-1">
                          It will never be able to propose payments again, including from{" "}
                          {agent.walletLabel.toLowerCase()} on {agent.network}. To use it again you would
                          register a new agent. If you only need a break, pause it instead.
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Button
                            variant="dangerSolid"
                            disabled={busy}
                            onClick={() => onSetStatus("REVOKED")}
                          >
                            Yes, revoke {agent.name}
                          </Button>
                          <Button variant="secondary" onClick={onCancelRevoke}>
                            Keep it
                          </Button>
                        </div>
                      </div>
                    ) : null}
    </>
  );
}
