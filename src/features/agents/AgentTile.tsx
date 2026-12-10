import Link from "@/components/ui/HardLink";
import { Button, ButtonLink, Card, Meter } from "@/components/ui";
import { Facts } from "@/components/ui/Facts";
import type { Tint } from "@/components/ui/monogramTint";
import { formatUtc, toNumber } from "@/lib/format";
import { AgentAction, AgentIcons } from "./AgentAction";
import { AgentEmblem } from "./AgentEmblem";
import {
  ABOVE_LINK,
  AgentBadges,
  StateAction,
  WaitingLine,
  formatDay,
  rulesHref,
  type AgentItemProps,
} from "./agentItem";
import { LOOK_MESSAGE, emblemVariant, limitMessage, lookFor, type Look } from "./agentLook";
import { emblemFor } from "./emblem";
import { awaitingFor } from "./pendingApprovals";
import { budgetFigures, meterText, spentFor, AWAITING_METER_LABEL, SPEND_METER_LABEL } from "./spendToday";

const RETRY = `${ABOVE_LINK} min-h-11 font-semibold underline underline-offset-2`;
/** Outlined, so "New agent" stays the only solid button on the page. */
const QUIET_ACTION = "!border-brand-indigo/30";

/** Flat band colours. A healthy agent takes its emblem's tint; the others are coloured by state. */
const STATE_BAND: Record<Exclude<Look, "ready">, string> = {
  revoked: "bg-ink/10",
  frozen: "bg-bad-soft",
  paused: "bg-brand-muted/20",
  "needs-rules": "bg-warn-soft",
};
const READY_BAND: Record<Tint, string> = {
  lilac: "bg-brand-lilac-soft",
  cyan: "bg-brand-cyan/40",
  periwinkle: "bg-brand-periwinkle/40",
  ice: "bg-brand-ice",
};

function BigFigure({ value, rest }: { value: string; rest: string }) {
  return (
    <>
      <span className="font-display text-2xl font-semibold tracking-tight text-brand-indigo">{value}</span>{" "}
      <span className="text-sm text-brand-muted">{rest}</span>
    </>
  );
}

function MissingRules({ agent, canWriteRules, saved, arrived, look, onOpenRules }: AgentItemProps & { look: Look }) {
  // The amber band already says it when this is the whole story; otherwise the panel carries the colour.
  const panel = look === "needs-rules" ? "" : "rounded-2xl bg-warn-soft px-4 py-3";
  return (
    <div className={`flex flex-1 flex-col items-start justify-center gap-2.5 ${panel}`}>
      <div className="text-sm leading-relaxed text-warn-ink">
        <p>
          {arrived ? "Created. " : ""}
          {look === "needs-rules"
            ? "It has no budget, so nothing it asks for can settle."
            : "No spending rules yet, so it has no budget."}
        </p>
        {saved ? null : <p>This demo agent exists only on this page.</p>}
      </div>
      {canWriteRules && onOpenRules ? (
        <Button
          variant="secondary"
          className={`${ABOVE_LINK} ${QUIET_ACTION}`}
          aria-label={`Set spending rules for ${agent.name}`}
          onClick={(event) => onOpenRules(agent.id, event.currentTarget, { edit: true })}
        >
          <AgentAction icon={AgentIcons.rules} label="Rules" />
        </Button>
      ) : canWriteRules && saved ? (
        <ButtonLink
          href={rulesHref(agent.id)}
          variant="secondary"
          className={`${ABOVE_LINK} ${QUIET_ACTION}`}
          aria-label={`Set spending rules for ${agent.name}`}
        >
          <AgentAction icon={AgentIcons.rules} label="Rules" />
        </ButtonLink>
      ) : null}
    </div>
  );
}

/** The middle of the card: the one thing about this agent's money that matters right now. */
function Budget(props: AgentItemProps & { look: Look }) {
  const { agent, rules, spend, onRetryRules, onRetrySpend, onOpenRules } = props;
  if (agent.status === "REVOKED") return null;
  if (!rules) return <p className="text-sm text-brand-muted">Open the agent to see its spending rules.</p>;
  if (rules.kind === "loading") {
    return (
      <div role="status">
        <span className="sr-only">Loading spending rules…</span>
        <div aria-hidden="true" className="space-y-2.5 motion-safe:animate-pulse">
          <div className="h-4 w-24 rounded bg-brand-indigo/10" />
          <div className="h-7 w-40 rounded bg-brand-indigo/10" />
          <div className="h-2 rounded-full bg-brand-indigo/10" />
          <div className="h-9 rounded-lg bg-brand-indigo/10" />
        </div>
      </div>
    );
  }
  if (rules.kind === "failed") {
    return (
      <p className="flex flex-wrap items-center gap-x-2 text-sm text-bad-ink">
        Spending rules couldn&apos;t load.
        <button type="button" onClick={onRetryRules} aria-label={`Retry loading rules for ${agent.name}`} className={RETRY}>
          Retry
        </button>
      </p>
    );
  }
  if (rules.kind === "none") return <MissingRules {...props} />;

  const { dailyBudget, perTxMax, approvalThreshold, asset } = rules.rules;
  const limit = toNumber(dailyBudget);
  const spent = spentFor(spend, agent, asset);
  const awaiting = awaitingFor(props.pending, agent.id, asset);
  const near = spent === null ? null : limitMessage(spent, limit);

  return (
    <div className="space-y-2.5">
      {spent !== null ? (
        <div className="space-y-2">
          <dl className="space-y-1.5 text-sm">
            {budgetFigures(rules.rules, spent).map((figure) => (
              <div key={figure.label} className="flex items-baseline justify-between gap-3">
                <dt className="text-brand-muted">{figure.label}</dt>
                <dd className="font-semibold tabular-nums">{figure.value}</dd>
              </div>
            ))}
          </dl>
          <Meter
            label={SPEND_METER_LABEL}
            used={spent}
            limit={limit}
            valueText={meterText(spent, limit, asset)}
          />
          {awaiting === null ? null : (
            <Meter
              label={AWAITING_METER_LABEL}
              used={awaiting}
              limit={limit}
              valueText={meterText(awaiting, limit, asset)}
            />
          )}
        </div>
      ) : (
        <div>
          <p className="text-sm text-brand-muted">Daily budget</p>
          <p className="mt-0.5 tabular-nums">
            <BigFigure value={limit.toFixed(2)} rest={asset} />
          </p>
          {spend?.kind === "loading" ? <p className="text-xs text-brand-muted">Loading today&apos;s payments…</p> : null}
          {spend?.kind === "failed" ? (
            <p className="flex flex-wrap items-center gap-x-2 text-xs text-bad-ink">
              Today&apos;s payments couldn&apos;t load.
              <button type="button" onClick={onRetrySpend} className={RETRY}>
                Retry
              </button>
            </p>
          ) : null}
        </div>
      )}
      {near ? <p className="text-sm font-semibold text-warn-ink">{near}</p> : null}
      <Facts
        columns={2}
        items={[
          { label: "Per-payment max", value: `${perTxMax} ${asset}` },
          { label: "Review above", value: `${approvalThreshold} ${asset}` },
        ]}
      />
      {onOpenRules ? (
        <button
          type="button"
          onClick={(event) => onOpenRules(agent.id, event.currentTarget)}
          aria-label={`View spending rules for ${agent.name}`}
          className={`${ABOVE_LINK} inline-flex min-h-11 items-center text-sm font-semibold text-brand-indigo underline-offset-4 hover:underline`}
        >
          <AgentAction icon={AgentIcons.rules} label="Rules" />
        </button>
      ) : null}
    </div>
  );
}

/** One agent as an ID card: a tinted band saying who and what state, then its money facts. */
export function AgentTile(props: AgentItemProps) {
  const { agent, rules, frozen, highlight, busy, shortId } = props;
  const look = lookFor({ status: agent.status, frozen, rules });
  const band = look === "ready" ? READY_BAND[emblemFor(agent.id).tint] : STATE_BAND[look];
  const message = look === "revoked" || look === "frozen" || look === "paused" ? LOOK_MESSAGE[look] : null;
  const network = rules?.kind === "set" ? rules.rules.network : agent.network;

  return (
    <li id={`agent-${agent.id}`} aria-busy={busy} className="flex">
      <Card
        as="article"
        interactive
        tone={look === "ready" || look === "needs-rules" ? "default" : "muted"}
        className={`relative flex w-full min-w-0 flex-col overflow-hidden !p-0 focus-within:bg-white ${highlight ? "agent-new" : ""}`}
      >
        <header className={`flex min-w-0 items-center gap-3 px-4 py-2 ${band}`}>
          <AgentEmblem id={agent.id} variant={emblemVariant(look)} className="size-13" />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base leading-tight font-semibold tracking-tight">
              {/* The link covers the whole card, so a click anywhere opens the agent. */}
              <Link
                href={`/agents/${agent.id}`}
                title={agent.name}
                className="line-clamp-2 break-words after:absolute after:inset-0 after:rounded-[1.35rem]"
              >
                {agent.name}
              </Link>
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <AgentBadges agent={agent} frozen={frozen} backed />
              {shortId ? <span className="font-mono text-xs text-ink">{shortId}</span> : null}
            </div>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-2.5 px-4 pt-3 pb-2.5">
          <WaitingLine {...props} />
          {message ? (
            <p
              className={`text-sm font-semibold ${
                look === "frozen" ? "text-bad-ink" : look === "paused" ? "text-warn-ink" : "text-brand-muted"
              }`}
            >
              {message}
            </p>
          ) : null}

          <div className="flex flex-1 flex-col">
            <Budget {...props} look={look} />
          </div>

          <footer className="flex min-h-11 items-center justify-between gap-3 border-t border-ink/5 pt-2.5">
            <p className="min-w-0 text-xs leading-snug text-brand-muted tabular-nums">
              <span className="block truncate">{network}</span>
              <span className="block">
                Changed{" "}
                <time dateTime={agent.updatedAt} title={formatUtc(agent.updatedAt)}>
                  {formatDay(agent.updatedAt)}
                </time>
              </span>
            </p>
            <span className="shrink-0">
              <StateAction {...props} />
            </span>
          </footer>
        </div>
      </Card>
    </li>
  );
}
