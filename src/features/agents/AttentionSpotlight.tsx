"use client";

import Link from "@/components/ui/HardLink";
import { Button, ButtonLink } from "@/components/ui";
import { AgentAction, AgentIcons } from "./AgentAction";
import { AgentEmblem } from "./AgentEmblem";
import { ATTENTION_SPOTLIGHT, type AttentionItem, type AttentionReason } from "./agentAttention";
import { rulesHref } from "./agentItem";
import { emblemVariant } from "./agentLook";

type Props = {
  items: readonly AttentionItem[];
  /** UX only; backend still enforces lifecycle. */
  canLifecycle: boolean;
  canWriteRules: boolean;
  canDecide: boolean;
  busyId: string | null;
  onResume: (agentId: string) => void;
  onShowRest: () => void;
};

function ctaFor(
  item: AttentionItem,
  {
    canLifecycle,
    canWriteRules,
    canDecide,
    busy,
    onResume,
  }: {
    canLifecycle: boolean;
    canWriteRules: boolean;
    canDecide: boolean;
    busy: boolean;
    onResume: () => void;
  },
) {
  const { agent, reason } = item;
  if (reason === "frozen") {
    return (
      <ButtonLink href={`/agents/${agent.id}`} variant="secondary" className="!border-brand-indigo/30">
        <AgentAction icon={AgentIcons.freeze} label="Freeze" />
      </ButtonLink>
    );
  }
  if (reason === "needs-rules") {
    if (!canWriteRules) {
      return (
        <ButtonLink href={`/agents/${agent.id}`} variant="secondary" className="!border-brand-indigo/30">
          <AgentAction icon={AgentIcons.open} label="Open" />
        </ButtonLink>
      );
    }
    return (
      <ButtonLink href={rulesHref(agent.id)} variant="secondary" className="!border-brand-indigo/30">
        <AgentAction icon={AgentIcons.rules} label="Rules" />
      </ButtonLink>
    );
  }
  if (reason === "waiting") {
    const verb = canDecide ? "Review" : "View";
    return (
      <ButtonLink
        href={`/approvals?agent=${encodeURIComponent(agent.id)}`}
        variant="secondary"
        className="!border-brand-indigo/30"
      >
        <AgentAction icon={AgentIcons.review} label={verb} />
      </ButtonLink>
    );
  }
  if (reason === "near-limit") {
    return (
      <ButtonLink href={`/agents/${agent.id}`} variant="secondary" className="!border-brand-indigo/30">
        <AgentAction icon={AgentIcons.open} label="Open" />
      </ButtonLink>
    );
  }
  if (reason === "paused" && canLifecycle) {
    return (
      <Button variant="secondary" className="!border-brand-indigo/30" disabled={busy} onClick={onResume}>
        {busy ? "Resuming…" : <AgentAction icon={AgentIcons.resume} label="Resume" />}
      </Button>
    );
  }
  return (
    <ButtonLink href={`/agents/${agent.id}`} variant="secondary" className="!border-brand-indigo/30">
      <AgentAction icon={AgentIcons.open} label="Open" />
    </ButtonLink>
  );
}

function lookFrom(reason: AttentionReason): "frozen" | "needs-rules" | "paused" | "ready" {
  if (reason === "frozen") return "frozen";
  if (reason === "needs-rules") return "needs-rules";
  if (reason === "paused") return "paused";
  return "ready";
}

/** Spotlight of agents that need a person, above the full fleet. */
export function AttentionSpotlight({
  items,
  canLifecycle,
  canWriteRules,
  canDecide,
  busyId,
  onResume,
  onShowRest,
}: Props) {
  if (items.length === 0) return null;
  const shown = items.slice(0, ATTENTION_SPOTLIGHT);
  const rest = items.length - shown.length;

  return (
    <section
      id="agent-attention"
      aria-label="Agents that need attention"
      className="scroll-mt-40 space-y-3 md:scroll-mt-24"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="font-display text-lg font-semibold tracking-tight text-ink">Needs attention</h2>
        <p className="text-sm text-brand-muted tabular-nums">
          {items.length} {items.length === 1 ? "agent" : "agents"}
        </p>
      </div>
      <ul className="space-y-2">
        {shown.map((item) => (
          <li
            key={item.agent.id}
            className="glass flex flex-wrap items-center gap-3 rounded-2xl px-3.5 py-3 sm:flex-nowrap"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white">
              <AgentEmblem
                id={item.agent.id}
                variant={emblemVariant(lookFrom(item.reason))}
                className="size-9"
              />
            </span>
            <div className="min-w-0 flex-1">
              <Link
                href={`/agents/${item.agent.id}`}
                className="font-semibold tracking-tight text-ink underline-offset-4 hover:underline"
              >
                {item.agent.name}
              </Link>
              <p className="text-sm text-warn-ink">{item.detail}</p>
            </div>
            <div className="w-full sm:w-auto sm:shrink-0">
              {ctaFor(item, {
                canLifecycle,
                canWriteRules,
                canDecide,
                busy: busyId === item.agent.id,
                onResume: () => onResume(item.agent.id),
              })}
            </div>
          </li>
        ))}
      </ul>
      {rest > 0 ? (
        <p className="text-sm text-brand-muted">
          <button
            type="button"
            onClick={onShowRest}
            className="min-h-11 font-semibold text-brand-indigo underline underline-offset-4 md:min-h-7"
          >
            Show {rest} more in the list
          </button>
        </p>
      ) : null}
    </section>
  );
}

/** Scroll target used from PageHeader “Your move”. */
export function scrollToAttention() {
  document.getElementById("agent-attention")?.scrollIntoView({ block: "start", behavior: "smooth" });
}
