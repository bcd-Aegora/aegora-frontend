import Link from "@/components/ui/HardLink";
import { ROW_INTERACTIVE, ROW_SURFACE, StatusBadge } from "@/components/ui";
import { formatUtc, toNumber } from "@/lib/format";
import { AgentAction, AgentIcons } from "./AgentAction";
import { AgentEmblem } from "./AgentEmblem";
import {
  ABOVE_LINK,
  AgentBadges,
  StateAction,
  WaitingLine,
  formatDay,
  hasStateAction,
  rulesHref,
  type AgentItemProps,
} from "./agentItem";
import { emblemVariant, limitMessage, lookFor } from "./agentLook";
import { awaitingFor } from "./pendingApprovals";
import { spentFor } from "./spendToday";

/** Desktop columns; below lg the row stacks. */
export const AGENT_GRID =
  "lg:grid lg:grid-cols-[minmax(0,2.6fr)_minmax(5.5rem,0.6fr)_minmax(0,2fr)_minmax(6rem,0.7fr)_8.5rem] lg:items-center lg:gap-4";

/** Today's settled figure under the limits, with the same warning the card gives. */
function Settled({ agent, spend, pending, onRetrySpend, asset, limit }: AgentItemProps & { asset: string; limit: string }) {
  if (!spend) return null;
  if (spend.kind === "loading") return <p className="text-xs text-brand-muted">Loading today&apos;s payments…</p>;
  if (spend.kind === "failed") {
    return (
      <p className="flex flex-wrap items-center gap-x-2 text-xs text-bad-ink">
        Today&apos;s payments couldn&apos;t load.
        <button
          type="button"
          onClick={onRetrySpend}
          aria-label={`Retry loading today's payments for ${agent.name}`}
          className={`${ABOVE_LINK} min-h-11 font-semibold underline underline-offset-2 lg:min-h-9`}
        >
          Retry
        </button>
      </p>
    );
  }
  const spent = spentFor(spend, agent, asset) ?? 0;
  const awaiting = awaitingFor(pending, agent.id, asset);
  const near = limitMessage(spent, toNumber(limit));
  return (
    <p className="text-xs tabular-nums">
      <span className="text-brand-muted">
        Approval Budget Used {spent.toFixed(2)} {asset}
      </span>
      {awaiting === null ? null : (
        <span className="block text-brand-muted">
          Awaiting a decision {awaiting.toFixed(2)} {asset}
        </span>
      )}
      {near ? <span className="block font-semibold text-warn-ink">{near}</span> : null}
    </p>
  );
}

const RULES_LINK = `${ABOVE_LINK} inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand-indigo underline-offset-4 hover:underline lg:min-h-9`;

function Rules(props: AgentItemProps) {
  const { agent, rules, canWriteRules, saved, onRetryRules, onOpenRules } = props;
  if (agent.status === "REVOKED") {
    return <p className="text-sm text-brand-muted">Retired with the agent</p>;
  }
  if (!rules) return <p className="text-sm text-brand-muted">Open the agent to see</p>;
  if (rules.kind === "loading") return <p className="text-sm text-brand-muted">Loading…</p>;
  if (rules.kind === "failed") {
    return (
      <p className="flex flex-wrap items-center gap-x-2 text-sm text-bad-ink">
        Couldn&apos;t load
        <button
          type="button"
          onClick={onRetryRules}
          aria-label={`Retry loading rules for ${agent.name}`}
          className={`${ABOVE_LINK} min-h-11 font-semibold underline underline-offset-2 lg:min-h-9`}
        >
          Retry
        </button>
      </p>
    );
  }
  if (rules.kind === "none") {
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <StatusBadge tone="warning">No rules yet</StatusBadge>
        {canWriteRules && onOpenRules ? (
          <button
            type="button"
            onClick={(event) => onOpenRules(agent.id, event.currentTarget, { edit: true })}
            aria-label={`Set spending rules for ${agent.name}`}
            className={RULES_LINK}
          >
            <AgentAction icon={AgentIcons.rules} label="Rules" />
          </button>
        ) : canWriteRules && saved ? (
          <Link href={rulesHref(agent.id)} aria-label={`Set spending rules for ${agent.name}`} className={RULES_LINK}>
            <AgentAction icon={AgentIcons.rules} label="Rules" />
          </Link>
        ) : null}
      </div>
    );
  }
  const { dailyBudget, perTxMax, approvalThreshold, asset, network } = rules.rules;
  return (
    <div className="min-w-0">
      <p className="text-sm font-semibold tabular-nums">
        Daily budget {dailyBudget} {asset} · Per-payment max {perTxMax} {asset}
      </p>
      <p className="text-xs text-brand-muted tabular-nums">
        Review above {approvalThreshold} {asset} · {network}
      </p>
      <Settled {...props} asset={asset} limit={dailyBudget} />
      {onOpenRules ? (
        <button
          type="button"
          onClick={(event) => onOpenRules(agent.id, event.currentTarget)}
          aria-label={`View spending rules for ${agent.name}`}
          className={RULES_LINK}
        >
          <AgentAction icon={AgentIcons.rules} label="Rules" />
        </button>
      ) : null}
    </div>
  );
}

/** One agent on one line: who it is, whether it can pay, its limits, and the next thing to do. */
export function AgentRow(props: AgentItemProps) {
  const { agent, rules, frozen, busy, highlight, saved, arrived } = props;
  const hasAction = hasStateAction(props);
  const look = lookFor({ status: agent.status, frozen, rules });

  return (
    <li
      id={`agent-${agent.id}`}
      aria-busy={busy}
      className={`relative ${ROW_SURFACE} ${ROW_INTERACTIVE} ${AGENT_GRID} ${highlight ? "agent-new" : ""} focus-within:bg-white`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white">
          <AgentEmblem id={agent.id} variant={emblemVariant(look)} className="size-9" />
        </span>
        <div className="min-w-0">
          {/* The link covers the whole row, so a click anywhere opens the agent. */}
          <Link
            href={`/agents/${agent.id}`}
            title={agent.name}
            className="line-clamp-2 font-semibold tracking-tight break-words after:absolute after:inset-0 after:rounded-2xl"
          >
            {agent.name}
          </Link>
          <p className="truncate font-mono text-xs text-brand-muted">{agent.id}</p>
          {arrived && !saved ? (
            <p className="text-xs text-brand-muted">This demo agent exists only on this page.</p>
          ) : null}
          <WaitingLine {...props} />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5 lg:mt-0">
        <AgentBadges agent={agent} frozen={frozen} />
      </div>

      <div className="mt-2 min-w-0 lg:mt-0">
        <span className="sr-only">Spending rules: </span>
        <Rules {...props} />
      </div>

      <p className="mt-2 text-xs text-brand-muted tabular-nums lg:mt-0">
        <span className="lg:sr-only">Last changed </span>
        <time dateTime={agent.updatedAt} title={formatUtc(agent.updatedAt)}>
          {formatDay(agent.updatedAt)}
        </time>
      </p>

      {/* Stacked rows have no use for a lone chevron, so without a button this appears on desktop only. */}
      <div
        className={`items-center justify-between gap-3 lg:mt-0 lg:flex lg:justify-end ${
          hasAction ? "mt-3 flex" : "hidden"
        }`}
      >
        {hasAction ? <StateAction {...props} /> : <span />}
        <AgentIcons.chevron aria-hidden="true" className="size-4 text-brand-muted" strokeWidth={1.8} />
      </div>
    </li>
  );
}
