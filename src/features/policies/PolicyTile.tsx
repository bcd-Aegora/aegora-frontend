"use client";

import { useRef } from "react";
import { Button, Card, StatusBadge } from "@/components/ui";
import type { Tint } from "@/components/ui/monogramTint";
import { AgentEmblem } from "@/features/agents/AgentEmblem";
import { emblemVariant, lookFor, type Look } from "@/features/agents/agentLook";
import type { RulesState } from "@/features/agents/agentRules";
import { emblemFor } from "@/features/agents/emblem";
import { shortHash } from "@/lib/format";
import { hasPolicy, rowStatus, type RowState } from "./policyListing";
import { LIMITS } from "./policyReview";
import type { AgentPolicy } from "./types";

type Props = {
  policy: AgentPolicy;
  state: RowState | undefined;
  canWrite: boolean;
  onOpen: (policy: AgentPolicy, trigger: HTMLElement, options?: { edit: boolean }) => void;
  onRetry: (agentId: string) => void;
};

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
const QUIET_ACTION = "!border-brand-indigo/30";

function rulesForLook(policy: AgentPolicy, state: RowState | undefined): RulesState {
  if (state?.kind === "loading") return { kind: "loading" };
  if (state?.kind === "failed") return { kind: "failed", failure: state.failure };
  if (!hasPolicy(policy)) return { kind: "none" };
  const current = policy.versions[0];
  return { kind: "set", version: current.version, rules: current.rules };
}

function cardLook(policy: AgentPolicy, state: RowState | undefined): Look {
  if (state?.kind === "failed") return "frozen";
  return lookFor({
    status: policy.agentStatus,
    frozen: false,
    rules: rulesForLook(policy, state),
  });
}

/** Agents-style card: emblem + status band, three equal limits, outlined CTA. */
export function PolicyTile({ policy, state, canWrite, onOpen, onRetry }: Props) {
  const current = policy.versions[0];
  const loading = state?.kind === "loading";
  const failed = state?.kind === "failed";
  const real = state === undefined && hasPolicy(policy);
  const canSetRules = state === undefined && !real && canWrite && policy.agentStatus !== "REVOKED";
  /** Same cohort as list rows: any non-revoked agent without a real policy needs attention. */
  const needsRules = state === undefined && !real && policy.agentStatus !== "REVOKED";
  const status = rowStatus(policy, state);
  const look = cardLook(policy, state);
  // Prefer the warn band whenever the list would tint the row, even if lookFor ranks "paused" first.
  const band = needsRules
    ? STATE_BAND["needs-rules"]
    : look === "ready"
      ? READY_BAND[emblemFor(policy.agentId).tint]
      : STATE_BAND[look];
  const actionLabel = failed ? "Retry" : canSetRules ? "Set rules" : "View";
  const actionRef = useRef<HTMLButtonElement>(null);
  const open = (trigger: HTMLElement) => onOpen(policy, trigger, { edit: canSetRules });

  return (
    <li
      aria-busy={loading}
      className={`flex ${state ? "" : "cursor-pointer"}`}
      onClick={(event) => {
        if (state) return;
        if ((event.target as HTMLElement).closest("button")) return;
        if (actionRef.current) open(actionRef.current);
      }}
    >
      <Card
        as="article"
        interactive={!state}
        tone={needsRules ? "attention" : look === "ready" ? "default" : "muted"}
        className={`relative flex w-full min-w-0 flex-col overflow-hidden !p-0 focus-within:bg-white ${
          needsRules ? "!bg-warn-soft" : ""
        }`}
      >
        <header className={`flex min-w-0 items-center gap-3 px-4 py-2 ${band}`}>
          <AgentEmblem
            id={policy.agentId}
            variant={loading ? "faded" : emblemVariant(needsRules ? "needs-rules" : look)}
            className="size-13"
          />
          <div className="min-w-0 flex-1">
            <h2 className="line-clamp-2 break-words font-display text-base leading-tight font-semibold tracking-tight">
              {policy.agentName}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
              <span className="font-mono text-xs text-ink" title={policy.agentId}>
                {shortHash(policy.agentId, 6, 6)}
              </span>
            </div>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-2.5 px-4 pt-3 pb-2.5">
          {real ? (
            <dl className="grid grid-cols-3 gap-2">
              {LIMITS.map(({ key, label }) => (
                <div key={key} className="min-w-0">
                  <dt className="text-xs text-brand-muted">{label}</dt>
                  <dd className="font-display text-xl font-semibold tracking-tight text-brand-indigo tabular-nums">
                    {current.rules[key]}
                  </dd>
                  <dd className="text-xs text-brand-muted">{current.rules.asset}</dd>
                </div>
              ))}
            </dl>
          ) : loading ? (
            <div className="grid grid-cols-3 gap-2 motion-safe:animate-pulse" aria-hidden="true">
              {[0, 1, 2].map((key) => (
                <div key={key} className="space-y-2">
                  <div className="h-3 w-12 rounded bg-brand-indigo/10" />
                  <div className="h-7 w-16 rounded bg-brand-indigo/10" />
                </div>
              ))}
            </div>
          ) : (
            <p className={`text-sm font-semibold leading-relaxed ${failed ? "text-bad-ink" : "text-warn-ink"}`}>
              {failed
                ? "Spending rules unknown"
                : policy.agentStatus === "REVOKED"
                  ? "No spending rules were set"
                  : "No budget until rules are set"}
            </p>
          )}

          <footer className="mt-auto flex min-h-11 items-center justify-between gap-3 border-t border-ink/5 pt-2.5">
            <p className="min-w-0 text-xs leading-snug text-brand-muted">
              {real ? (
                <>
                  <span className="block truncate">{current.rules.network}</span>
                  <span className="block truncate">
                    v{current.version}
                    {current.status === "ACTIVE" ? " active" : " retired"}
                  </span>
                </>
              ) : (
                <span className="block truncate">Spending rules</span>
              )}
            </p>
            <Button
              ref={actionRef}
              variant="secondary"
              className={`relative z-10 shrink-0 whitespace-nowrap ${canSetRules ? QUIET_ACTION : ""}`}
              disabled={loading}
              aria-label={`${actionLabel} for ${policy.agentName}`}
              onClick={(event) => {
                event.stopPropagation();
                if (failed) onRetry(policy.agentId);
                else open(event.currentTarget);
              }}
            >
              {actionLabel}
            </Button>
          </footer>
        </div>
      </Card>
    </li>
  );
}
