"use client";

import { useRef } from "react";
import { Button, ROW_INTERACTIVE, ROW_SURFACE, StatusBadge } from "@/components/ui";
import { AgentEmblem } from "@/features/agents/AgentEmblem";
import { emblemVariant, lookFor } from "@/features/agents/agentLook";
import type { RulesState } from "@/features/agents/agentRules";
import { shortHash } from "@/lib/format";
import { hasPolicy, rowStatus, type RowState } from "./policyListing";
import { LIMITS } from "./policyReview";
import type { AgentPolicy } from "./types";

/** Six columns on desktop; on mobile the row stacks and the three limits sit side by side. */
export const POLICY_GRID =
  "md:grid md:grid-cols-[minmax(0,2.2fr)_minmax(8.5rem,1.1fr)_repeat(3,minmax(0,1fr))_minmax(6.5rem,auto)] md:items-center md:gap-4";

const QUIET_ACTION = "!border-brand-indigo/30";

type Props = {
  policy: AgentPolicy;
  state: RowState | undefined;
  /** UX only; the backend still enforces policies:write. */
  canWrite: boolean;
  /** `edit` opens straight into the form, for an agent that has no rules yet. */
  onOpen: (policy: AgentPolicy, trigger: HTMLElement, options?: { edit: boolean }) => void;
  onRetry: (agentId: string) => void;
};

function rulesForLook(policy: AgentPolicy, state: RowState | undefined): RulesState {
  if (state?.kind === "loading") return { kind: "loading" };
  if (state?.kind === "failed") return { kind: "failed", failure: state.failure };
  if (!hasPolicy(policy)) return { kind: "none" };
  const current = policy.versions[0];
  return { kind: "set", version: current.version, rules: current.rules };
}

/** One agent's spending rules. The button is the single keyboard stop; a click on the row does the same. */
export function PolicyRow({ policy, state, canWrite, onOpen, onRetry }: Props) {
  const current = policy.versions[0];
  const loading = state?.kind === "loading";
  const failed = state?.kind === "failed";
  const real = state === undefined && hasPolicy(policy);
  const canSetRules = state === undefined && !real && canWrite && policy.agentStatus !== "REVOKED";
  const needsRules = state === undefined && !real && policy.agentStatus !== "REVOKED";
  const status = rowStatus(policy, state);
  const look =
    state?.kind === "failed"
      ? ("frozen" as const)
      : lookFor({
          status: policy.agentStatus,
          frozen: false,
          rules: rulesForLook(policy, state),
        });
  const actionLabel = failed ? "Retry" : canSetRules ? "Set rules" : "View";
  /* The action button is the focus target, so a modal that closes can return focus to it. */
  const actionRef = useRef<HTMLButtonElement>(null);

  const open = (trigger: HTMLElement) => onOpen(policy, trigger, { edit: canSetRules });

  return (
    <li
      aria-busy={loading}
      onClick={(event) => {
        if (state) return;
        if ((event.target as HTMLElement).closest("button")) return;
        if (actionRef.current) open(actionRef.current);
      }}
      className={`${ROW_SURFACE} ${state ? "" : ROW_INTERACTIVE} ${POLICY_GRID} ${
        needsRules ? "!bg-warn-soft md:hover:!bg-warn-soft" : ""
      }`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <AgentEmblem
          id={policy.agentId}
          variant={loading ? "faded" : emblemVariant(look)}
          className="size-10 shrink-0"
        />
        <div className="min-w-0">
          <p className="truncate font-semibold tracking-tight" title={policy.agentName}>
            {policy.agentName}
          </p>
          {/* Both ends of the ID: agents often share a name, and their IDs often share a prefix. */}
          <p className="truncate font-mono text-xs text-brand-muted" title={policy.agentId}>
            {shortHash(policy.agentId, 6, 6)}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 md:mt-0">
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
        {real ? (
          <span className="text-xs text-brand-muted">
            v{current.version}
            {current.status === "ACTIVE" ? "" : " retired"} · {current.rules.asset} · {current.rules.network}
          </span>
        ) : null}
      </div>

      {real ? (
        <div className="mt-3 grid grid-cols-3 gap-3 md:contents">
          {LIMITS.map(({ key, label }) => (
            <p key={key} className="min-w-0">
              <span className="block text-xs text-brand-muted md:sr-only">{label}</span>
              <span className="text-sm font-semibold break-words tabular-nums">{current.rules[key]}</span>
            </p>
          ))}
        </div>
      ) : loading ? (
        <>
          {LIMITS.map(({ key }) => (
            <span
              key={key}
              aria-hidden="true"
              className="hidden h-3.5 w-20 max-w-full rounded bg-brand-indigo/10 motion-safe:animate-pulse md:block"
            />
          ))}
        </>
      ) : (
        <p className="mt-2 text-sm text-warn-ink md:col-span-3 md:mt-0">
          {failed
            ? "Spending rules unknown"
            : policy.agentStatus === "REVOKED"
              ? "No spending rules were set"
              : "No budget until rules are set"}
        </p>
      )}

      <div className="mt-3 md:mt-0 md:justify-self-end">
        <Button
          ref={actionRef}
          variant="secondary"
          className={`w-full whitespace-nowrap md:w-auto ${canSetRules ? QUIET_ACTION : ""}`}
          disabled={loading}
          aria-label={`${actionLabel} for ${policy.agentName}`}
          onClick={(event) => {
            if (failed) onRetry(policy.agentId);
            else open(event.currentTarget);
          }}
        >
          {actionLabel}
        </Button>
      </div>
    </li>
  );
}
