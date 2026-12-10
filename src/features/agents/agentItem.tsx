import Link from "@/components/ui/HardLink";
import { Button, ButtonLink, StatusBadge } from "@/components/ui";
import { AgentAction, AgentIcons } from "./AgentAction";
import type { RulesState } from "./agentRules";
import { waitingLabel, type PendingState } from "./pendingApprovals";
import type { SpendState } from "./spendToday";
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
  canDecide: boolean;
  /** False for a demo agent that exists only on this page, so there is nowhere to send the person. */
  saved: boolean;
  highlight: boolean;
  /** True for the agent just created, until the list is searched, filtered or sorted. */
  arrived: boolean;
  /** Set only when another loaded agent has the same name. */
  shortId?: string;
  /** Payments from this agent waiting for a person; 0 when none or unknown. */
  waiting: number;
  /** The same waiting approvals, so a card can also state how much money they hold. */
  pending: PendingState | undefined;
  /** Undefined when the role cannot read payments. */
  spend: SpendState | undefined;
  onRetrySpend: () => void;
  onSetStatus: (status: AgentStatus) => void;
  onRetryRules: () => void;
  /** When set, primary rules CTAs open the in-page modal instead of navigating. */
  onOpenRules?: (agentId: string, trigger: HTMLElement, options?: { edit: boolean }) => void;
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

/** `backed` puts a white chip behind each badge, so it stays readable on a tinted band. */
export function AgentBadges({ agent, frozen, backed = false }: { agent: Agent; frozen: boolean; backed?: boolean }) {
  const chip = backed ? "inline-flex rounded-full bg-white" : "inline-flex";
  return (
    <>
      <span className={chip}>
        <StatusBadge tone={STATUS_TONE[agent.status]}>{STATUS_LABEL[agent.status]}</StatusBadge>
      </span>
      {frozen && agent.status !== "REVOKED" ? (
        <span className={chip}>
          <StatusBadge tone="danger">Frozen</StatusBadge>
        </span>
      ) : null}
    </>
  );
}

export function hasStateAction({
  agent,
  frozen,
  canLifecycle,
}: Pick<AgentItemProps, "agent" | "frozen" | "canLifecycle">): boolean {
  return agent.status !== "REVOKED" && (frozen || canLifecycle);
}

/** The one action an item offers for its state: view a freeze, or pause and resume. */
export function StateAction({
  agent,
  frozen,
  busy,
  canLifecycle,
  onSetStatus,
}: Pick<AgentItemProps, "agent" | "frozen" | "busy" | "canLifecycle" | "onSetStatus">) {
  const next = toggleFor(agent.status);
  if (!next) return null;
  if (frozen) {
    return (
      <ButtonLink
        href={`/agents/${agent.id}`}
        variant="secondary"
        className={`${ABOVE_LINK} whitespace-nowrap`}
        aria-label={`View freeze for ${agent.name}`}
      >
        <AgentAction icon={AgentIcons.freeze} label="Freeze" />
      </ButtonLink>
    );
  }
  if (!canLifecycle) return null;
  const label = next === "PAUSED" ? "Pause" : "Resume";
  const icon = next === "PAUSED" ? AgentIcons.pause : AgentIcons.resume;
  return (
    <Button
      variant="secondary"
      className={ABOVE_LINK}
      aria-label={`${label} ${agent.name}`}
      disabled={busy}
      onClick={() => onSetStatus(next)}
    >
      {busy ? (
        next === "PAUSED" ? (
          "Pausing…"
        ) : (
          "Resuming…"
        )
      ) : (
        <AgentAction icon={icon} label={label} />
      )}
    </Button>
  );
}

/** Shown only when something is waiting, with the way to it. */
export function WaitingLine({ agent, waiting, canDecide }: Pick<AgentItemProps, "agent" | "waiting" | "canDecide">) {
  if (waiting === 0) return null;
  const verb = canDecide ? "Review" : "View";
  return (
    <p className="-my-1.5 flex flex-wrap items-center gap-x-2 text-sm">
      <span className="font-semibold text-warn-ink">{waitingLabel(waiting)}</span>
      <Link
        href={`/approvals?agent=${encodeURIComponent(agent.id)}`}
        aria-label={`${verb} payments waiting from ${agent.name}`}
        className={`${ABOVE_LINK} inline-flex min-h-11 items-center font-semibold text-brand-indigo underline underline-offset-4`}
      >
        <AgentAction icon={AgentIcons.review} label={verb} />
      </Link>
    </p>
  );
}
