import Link from "next/link";
import { ButtonLink, Card, Meter, Monogram, tintFor } from "@/components/ui";
import type { Transaction } from "@/features/transactions/types";
import { formatUtc, toNumber } from "@/lib/format";
import { ABOVE_LINK, AgentBadges, ToggleButton, formatDay, rulesHref, toggleFor, type AgentItemProps } from "./agentItem";
import { settledToday } from "./spendToday";

/** Today's payments, loaded once for the whole list. */
export type SpendState =
  | { kind: "loading" }
  | { kind: "ready"; transactions: readonly Transaction[]; day: string }
  | { kind: "failed" };

type Props = AgentItemProps & {
  /** Undefined when the role cannot read payments. */
  spend: SpendState | undefined;
  onRetrySpend: () => void;
};

const RETRY = `${ABOVE_LINK} min-h-11 font-semibold underline underline-offset-2`;

function Quiet({ children }: { children: string }) {
  return <p className="text-sm leading-relaxed text-brand-muted">{children}</p>;
}

function BigFigure({ value, rest }: { value: string; rest: string }) {
  return (
    <>
      <span className="font-display text-3xl font-semibold tracking-tight text-brand-indigo">{value}</span>{" "}
      <span className="text-sm text-brand-muted">{rest}</span>
    </>
  );
}

/** The middle of the card: the one thing about this agent's money that matters right now. */
function Budget({ agent, rules, spend, canWriteRules, saved, onRetryRules, onRetrySpend }: Props) {
  if (agent.status === "REVOKED") return <Quiet>Retired. It can never ask to pay again.</Quiet>;
  if (!rules) return <Quiet>Open the agent to see its spending rules.</Quiet>;
  if (rules.kind === "loading") {
    return (
      <div role="status">
        <span className="sr-only">Loading spending rules…</span>
        <div aria-hidden="true" className="space-y-3 motion-safe:animate-pulse">
          <div className="h-4 w-24 rounded bg-brand-indigo/10" />
          <div className="h-8 w-40 rounded bg-brand-indigo/10" />
          <div className="h-2 rounded-full bg-brand-indigo/10" />
          <div className="h-14 rounded-xl bg-brand-indigo/10" />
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
  if (rules.kind === "none") {
    return (
      <div className="flex flex-1 flex-col items-start justify-center gap-3 rounded-2xl bg-warn-soft px-4 py-4">
        <div>
          <p className="font-display text-lg font-semibold tracking-tight text-warn-ink">No spending rules yet</p>
          <p className="mt-1 text-sm leading-relaxed text-warn-ink">
            It has no budget, so nothing it asks for can settle.
          </p>
        </div>
        {canWriteRules && saved ? (
          <ButtonLink href={rulesHref(agent.id)} className={ABOVE_LINK} aria-label={`Set spending rules for ${agent.name}`}>
            Set spending rules
          </ButtonLink>
        ) : null}
      </div>
    );
  }

  const { dailyBudget, perTxMax, approvalThreshold, asset } = rules.rules;
  const limit = toNumber(dailyBudget);
  const spent =
    spend?.kind === "ready"
      ? settledToday(spend.transactions, { agentId: agent.id, agentName: agent.name, asset, day: spend.day })
      : null;

  return (
    <div className="space-y-4">
      {spent !== null ? (
        <Meter
          label="Settled today"
          used={spent}
          limit={limit}
          valueText={`${spent.toFixed(2)} of ${limit.toFixed(2)} ${asset}`}
          headline={<BigFigure value={spent.toFixed(2)} rest={`of ${limit.toFixed(2)} ${asset} a day`} />}
        />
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
      <dl className="grid grid-cols-2 gap-2">
        {[
          { label: "Max per payment", value: `${perTxMax} ${asset}` },
          { label: "Review above", value: `${approvalThreshold} ${asset}` },
        ].map((fact) => (
          <div key={fact.label} className="rounded-xl bg-brand-ice/70 px-3 py-2">
            <dt className="text-xs text-brand-muted">{fact.label}</dt>
            <dd className="text-sm font-semibold break-words tabular-nums">{fact.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** One agent as a card: who it is, how much of today's budget it has used, and the next thing to do. */
export function AgentTile(props: Props) {
  const { agent, rules, frozen, canLifecycle, highlight, busy } = props;
  const stopped =
    agent.status === "REVOKED"
      ? null
      : frozen
        ? "Frozen: new requests are blocked."
        : agent.status === "PAUSED"
          ? "Paused: new requests are refused."
          : null;
  const network = rules?.kind === "set" ? rules.rules.network : agent.network;

  return (
    <li id={`agent-${agent.id}`} aria-busy={busy} className="flex">
      <Card
        as="article"
        interactive
        tone={agent.status === "ACTIVE" ? "default" : "muted"}
        className={`relative flex w-full min-w-0 flex-col gap-4 focus-within:bg-white ${highlight ? "agent-new" : ""}`}
      >
        <header className="flex min-w-0 items-start gap-3">
          <Monogram name={agent.name} size="lg" tint={tintFor(agent.id)} />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg leading-snug font-semibold tracking-tight">
              {/* The link covers the whole card, so a click anywhere opens the agent. */}
              <Link
                href={`/agents/${agent.id}`}
                title={agent.name}
                className="line-clamp-2 break-words after:absolute after:inset-0 after:rounded-[1.35rem]"
              >
                {agent.name}
              </Link>
            </h2>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <AgentBadges agent={agent} frozen={frozen} />
            </div>
          </div>
        </header>

        {stopped ? (
          <p className={`text-sm font-semibold ${frozen ? "text-bad-ink" : "text-warn-ink"}`}>{stopped}</p>
        ) : null}

        <div className="flex flex-1 flex-col">
          <Budget {...props} />
        </div>

        <p className="text-xs text-brand-muted tabular-nums">
          {network} · Changed{" "}
          <time dateTime={agent.updatedAt} title={formatUtc(agent.updatedAt)}>
            {formatDay(agent.updatedAt)}
          </time>
        </p>

        <footer className="flex min-h-11 items-center justify-between gap-3 border-t border-ink/5 pt-3">
          {toggleFor(agent.status) && canLifecycle ? <ToggleButton {...props} /> : <span />}
          <span aria-hidden="true" className="text-sm font-semibold text-brand-indigo">
            Open →
          </span>
        </footer>
      </Card>
    </li>
  );
}
