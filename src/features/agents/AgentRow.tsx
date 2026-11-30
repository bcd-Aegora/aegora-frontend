import Link from "next/link";
import { Monogram, ROW_INTERACTIVE, ROW_SURFACE, StatusBadge, tintFor } from "@/components/ui";
import { formatUtc } from "@/lib/format";
import { ABOVE_LINK, AgentBadges, ToggleButton, formatDay, rulesHref, toggleFor, type AgentItemProps } from "./agentItem";

/** Desktop columns; below lg the row stacks. */
export const AGENT_GRID =
  "lg:grid lg:grid-cols-[minmax(0,2.6fr)_minmax(5.5rem,0.6fr)_minmax(0,2fr)_minmax(6rem,0.7fr)_6.5rem] lg:items-center lg:gap-4";

function Rules({ agent, rules, canWriteRules, saved, onRetryRules }: AgentItemProps) {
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
        {canWriteRules && saved ? (
          <Link
            href={rulesHref(agent.id)}
            aria-label={`Set spending rules for ${agent.name}`}
            className={`${ABOVE_LINK} inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand-indigo underline-offset-4 hover:underline lg:min-h-9`}
          >
            Set rules <span aria-hidden="true">→</span>
          </Link>
        ) : null}
      </div>
    );
  }
  const { dailyBudget, perTxMax, approvalThreshold, asset, network } = rules.rules;
  return (
    <div className="min-w-0">
      <p className="text-sm font-semibold tabular-nums">
        {dailyBudget} {asset} a day · {perTxMax} {asset} max
      </p>
      <p className="text-xs text-brand-muted tabular-nums">
        Review above {approvalThreshold} {asset} · {network}
      </p>
    </div>
  );
}

/** One agent on one line: who it is, whether it can pay, its limits, and the next thing to do. */
export function AgentRow(props: AgentItemProps) {
  const { agent, frozen, busy, canLifecycle, highlight } = props;
  const hasToggle = canLifecycle && toggleFor(agent.status) !== null;

  return (
    <li
      id={`agent-${agent.id}`}
      aria-busy={busy}
      className={`relative ${ROW_SURFACE} ${ROW_INTERACTIVE} ${AGENT_GRID} ${highlight ? "agent-new" : ""} focus-within:bg-white`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <Monogram name={agent.name} tint={tintFor(agent.id)} />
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
          hasToggle ? "mt-3 flex" : "hidden"
        }`}
      >
        {hasToggle ? <ToggleButton {...props} /> : <span />}
        <span aria-hidden="true" className="text-lg text-brand-muted">
          ›
        </span>
      </div>
    </li>
  );
}
