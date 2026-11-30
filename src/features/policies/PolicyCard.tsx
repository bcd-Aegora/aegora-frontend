"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Button, Facts, Notice, StatusBadge, type StatusTone } from "@/components/ui";
import { formatUtc, shortHash } from "@/lib/format";
import { describePolicy } from "./describePolicy";
import { LimitScale } from "./LimitScale";
import { PolicyChanges } from "./PolicyChanges";
import { ruleFacts } from "./policyDraft";
import { canDrawScale } from "./policyReview";
import type { AgentPolicy, PolicyVersion } from "./types";

const AGENT_TONE: Record<AgentPolicy["agentStatus"], StatusTone> = {
  ACTIVE: "success",
  PAUSED: "warning",
  REVOKED: "danger",
};
const AGENT_LABEL: Record<AgentPolicy["agentStatus"], string> = {
  ACTIVE: "Agent active",
  PAUSED: "Agent paused",
  REVOKED: "Agent revoked",
};
const VERSION_TONE: Record<PolicyVersion["status"], StatusTone> = {
  ACTIVE: "success",
  SUPERSEDED: "neutral",
  RETIRED: "danger",
};

/** Shown by the payment-limit strip, so the grid below it does not repeat them. */
const IN_STRIP = new Set(["perTxMax", "approvalThreshold"]);

function Disclosure({ summary, children }: { summary: string; children: ReactNode }) {
  return (
    <details className="group glass-thin rounded-2xl">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-2xl px-3 text-sm font-semibold marker:hidden">
        <span>{summary}</span>
        <span aria-hidden="true" className="transition group-open:rotate-180">
          ▾
        </span>
      </summary>
      <div className="border-t border-ink/5 p-3">{children}</div>
    </details>
  );
}

type Props = {
  policy: AgentPolicy;
  /** UX only; the backend still enforces policies:write. */
  canWrite: boolean;
  /** The publish form, which takes the place of the current rules while someone is editing. */
  form: ReactNode;
  onStartEdit: () => void;
  /** When true, the agent name heading is omitted (the modal header already shows it). */
  hideTitle?: boolean;
};

/** One agent's rules: who and which version, the action, where payments land, then the detail. */
export function PolicyCard({ policy, canWrite, form, onStartEdit, hideTitle = false }: Props) {
  const [current, ...older] = policy.versions;
  const isFirst = current.version === 0;
  const revoked = policy.agentStatus === "REVOKED";
  const editable = canWrite && !revoked;
  const strip = !isFirst && !revoked && canDrawScale(current.rules);
  const facts = ruleFacts(current.rules).filter((fact) => !strip || !IN_STRIP.has(fact.key));

  // Leaving the form hands focus back to the button that opened it.
  const editRef = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);
  const editing = Boolean(form);
  useEffect(() => {
    if (wasEditing.current && !editing) editRef.current?.focus({ preventScroll: true });
    wasEditing.current = editing;
  }, [editing]);

  return (
    <div className="space-y-4">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          {hideTitle ? null : (
            <h2 className="font-display text-xl font-semibold tracking-tight">{policy.agentName}</h2>
          )}
          <StatusBadge tone={AGENT_TONE[policy.agentStatus]}>{AGENT_LABEL[policy.agentStatus]}</StatusBadge>
          <StatusBadge tone={isFirst ? "warning" : VERSION_TONE[current.status]}>
            {isFirst ? "No rules yet" : `v${current.version} ${current.status === "ACTIVE" ? "active" : "retired"}`}
          </StatusBadge>
        </div>
        {!isFirst ? (
          <p className={`${hideTitle ? "mt-0" : "mt-1"} text-sm text-brand-muted`}>
            Published {formatUtc(current.publishedAt)} by {current.publishedBy}. {current.note}
          </p>
        ) : null}
      </div>

      {form ?? (
        <>
          {editable ? (
            <Button ref={editRef} onClick={onStartEdit}>
              {isFirst ? "Set first rules" : "Change limits"}
            </Button>
          ) : revoked ? (
            <Notice>
              {policy.agentName} is revoked, so {isFirst ? "rules cannot be set" : "its rules cannot be changed"}.
            </Notice>
          ) : (
            <Notice tone="warning">Your role can view these rules but cannot change them.</Notice>
          )}

          {isFirst ? (
            <p className="text-sm leading-relaxed text-brand-muted">
              {revoked
                ? "No rules were ever set."
                : "Without rules this agent has no budget — payments will not settle until limits are published."}
            </p>
          ) : (
            <>
              {policy.agentStatus === "PAUSED" ? (
                <Notice tone="warning">Paused: new payments are refused until the agent is resumed.</Notice>
              ) : null}
              {strip ? <LimitScale rules={current.rules} /> : null}
              <Facts columns={3} items={facts} />
              <Disclosure summary="Read as a sentence">
                <p className="text-sm leading-relaxed">
                  {describePolicy(current.rules, policy.agentStatus)}{" "}
                  <span className="text-brand-muted">The backend decides each payment.</span>
                </p>
              </Disclosure>
              <PolicyChanges older={older[0]} newer={current} />
              <p className="text-xs text-brand-muted">
                Policy hash{" "}
                {/* A demo publish holds a sentence where the hash will go; shortening it would garble it. */}
                {current.hash.includes(" ") ? current.hash : <code className="font-mono">{shortHash(current.hash)}</code>}
                {current.anchored ? " · committed on-chain as evidence" : " · not yet committed on-chain"}
              </p>
            </>
          )}
        </>
      )}

      {!form && older.length > 0 ? (
        <Disclosure summary={`Version history (${older.length} earlier)`}>
          <ul className="grid gap-3">
            {older.map((version, index) => (
              <li key={version.version} className="rounded-lg bg-brand-pearl/60 p-3">
                <p className="text-sm font-semibold">
                  v{version.version}{" "}
                  <span className="font-normal text-brand-muted">
                    · {formatUtc(version.publishedAt)} · {version.note}
                  </span>
                </p>
                <p className="mt-1 text-xs text-brand-muted tabular-nums">
                  Daily {version.rules.dailyBudget} · per-payment {version.rules.perTxMax} · review above{" "}
                  {version.rules.approvalThreshold} {version.rules.asset}
                </p>
                <div className="mt-2">
                  <PolicyChanges older={older[index + 1]} newer={version} />
                </div>
              </li>
            ))}
          </ul>
        </Disclosure>
      ) : null}
    </div>
  );
}
