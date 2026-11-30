import { Button, StatusBadge } from "@/components/ui";
import type { RulesState } from "./agentRules";
import { STATUS_LABEL, STATUS_TONE } from "./statusStyles";
import type { Agent, AgentStatus } from "./types";

/** What both layouts of the agent list (card and row) need to show one agent. */
export type AgentItemProps = {
  agent: Agent;
  /** Undefined when unknown, for example when the role cannot read policies. */
  rules: RulesState | undefined;
  frozen: boolean;
  busy: boolean;
  /** UX only; the backend still enforces these. */
  canLifecycle: boolean;
  canWriteRules: boolean;
  /** False for a demo agent that exists only on this page, so there is nowhere to send the person. */
  saved: boolean;
  highlight: boolean;
  onSetStatus: (status: AgentStatus) => void;
  onRetryRules: () => void;
};

/** Sits above the item-wide link so it stays clickable. */
export const ABOVE_LINK = "relative z-10";

/** Date only, in UTC, so server and browser agree. The full time is in the tooltip and on the agent page. */
export function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { timeZone: "UTC", dateStyle: "medium" });
}

export const rulesHref = (agentId: string) => `/policies?agent=${encodeURIComponent(agentId)}`;

/** The reversible action for a status, if there is one. Revoking lives on the agent page. */
export function toggleFor(status: AgentStatus): AgentStatus | null {
  return status === "ACTIVE" ? "PAUSED" : status === "PAUSED" ? "ACTIVE" : null;
}

export function AgentBadges({ agent, frozen }: { agent: Agent; frozen: boolean }) {
  return (
    <>
      <StatusBadge tone={STATUS_TONE[agent.status]}>{STATUS_LABEL[agent.status]}</StatusBadge>
      {frozen && agent.status !== "REVOKED" ? <StatusBadge tone="danger">Frozen</StatusBadge> : null}
    </>
  );
}

/** Pause or resume. Renders nothing when the agent is revoked or the role cannot do it. */
export function ToggleButton({
  agent,
  busy,
  canLifecycle,
  onSetStatus,
}: Pick<AgentItemProps, "agent" | "busy" | "canLifecycle" | "onSetStatus">) {
  const next = toggleFor(agent.status);
  if (!next || !canLifecycle) return null;
  const label = next === "PAUSED" ? "Pause" : "Resume";
  return (
    <Button
      variant="secondary"
      className={ABOVE_LINK}
      aria-label={`${label} ${agent.name}`}
      disabled={busy}
      onClick={() => onSetStatus(next)}
    >
      {busy ? (next === "PAUSED" ? "Pausing…" : "Resuming…") : label}
    </Button>
  );
}
