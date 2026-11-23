import type { FormEvent, ReactNode } from "react";
import { Button, Card, Facts, Field, Notice, StatusBadge, type StatusTone } from "@/components/ui";
import { formatUtc, shortHash } from "@/lib/format";
import { describePolicy } from "./describePolicy";
import { LimitScale } from "./LimitScale";
import { PolicyChanges } from "./PolicyChanges";
import { ruleFacts, type Draft, type DraftErrors } from "./policyDraft";
import type { AgentPolicy, PolicyVersion } from "./types";

/** Inside the drawer the panel is already the surface, so the card chrome is dropped. */
function EmbeddedShell({ children }: { children: ReactNode }) {
  return <div>{children}</div>;
}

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

type Props = {
  policy: AgentPolicy;
  isEditing: boolean;
  busy: boolean;
  /** UX only — backend still enforces policies:write. */
  canWrite?: boolean;
  /** Render without the outer Card (used inside the drawer). */
  embedded?: boolean;
  draft: Draft;
  errors: DraftErrors;
  onStartEdit: () => void;
  onCancel: () => void;
  onDraftChange: (draft: Draft) => void;
  onPublish: (event: FormEvent<HTMLFormElement>) => void;
};

/** One agent's current policy, its limits, the publish form and earlier versions. */
export function PolicyCard({
  policy,
  isEditing,
  busy,
  canWrite = true,
  embedded = false,
  draft,
  errors,
  onStartEdit,
  onCancel,
  onDraftChange,
  onPublish,
}: Props) {
  const [current, ...older] = policy.versions;
  const editable = canWrite && policy.agentStatus !== "REVOKED";
  const isFirst = current.version === 0;
  const nextVersion = isFirst ? 1 : current.version + 1;
  const Shell = embedded ? EmbeddedShell : Card;
  return (
          <Shell>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-xl font-semibold tracking-tight">
                    {policy.agentName}
                  </h2>
                  <StatusBadge tone={AGENT_TONE[policy.agentStatus]}>
                    {AGENT_LABEL[policy.agentStatus]}
                  </StatusBadge>
                  <StatusBadge tone={isFirst ? "warning" : VERSION_TONE[current.status]}>
                    {isFirst
                      ? "No policy yet"
                      : `v${current.version} ${current.status === "ACTIVE" ? "active" : "retired"}`}
                  </StatusBadge>
                </div>
                <p className="mt-1 text-sm text-brand-muted">
                  {isFirst
                    ? current.note
                    : `Published ${formatUtc(current.publishedAt)} by ${current.publishedBy}. ${current.note}`}
                </p>
              </div>
              {editable && !isEditing ? (
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={onStartEdit}
                  aria-label={
                    isFirst
                      ? `Publish first policy for ${policy.agentName}`
                      : `Publish a new version for ${policy.agentName}`
                  }
                >
                  {isFirst ? "Publish first policy…" : "New version…"}
                </Button>
              ) : null}
            </div>

            {!isFirst && editable ? <LimitScale rules={current.rules} /> : null}

            {!isFirst ? (
              <div className="mt-4">
                <Facts columns={3} items={ruleFacts(current.rules)} />
              </div>
            ) : null}

            {!isFirst ? (
              <div className="mt-4 space-y-4">
                <p className="text-sm leading-relaxed">
                  <span className="font-semibold">Current rules: </span>
                  {describePolicy(current.rules, policy.agentStatus)}{" "}
                  <span className="text-brand-muted">
                    The backend decides each payment.
                  </span>
                </p>
                <PolicyChanges older={older[0]} newer={current} />
              </div>
            ) : null}

            {!isFirst ? (
              <p className="mt-4 text-xs text-brand-muted">
                Policy hash <code className="font-mono">{shortHash(current.hash)}</code>
                {current.anchored
                  ? " · committed on-chain as evidence"
                  : " · not yet committed on-chain"}
              </p>
            ) : null}

            {!editable ? (
              <Notice className="mt-4">
                {policy.agentName} is revoked, so its policy is retired and cannot be changed.
              </Notice>
            ) : null}

            {isEditing ? (
              <form
                onSubmit={onPublish}
                noValidate
                className="mt-4 grid gap-4 glass-thin rounded-2xl p-4"
              >
                <div>
                  <p className="text-sm font-semibold">
                    Publish version {nextVersion} for {policy.agentName}
                  </p>
                  <p className="mt-1 text-sm text-brand-muted">
                    Requests evaluated after you publish use the new version. Earlier decisions
                    keep citing the version that decided them. Limits are stored as integer base
                    units ({current.rules.asset} on {current.rules.network}).
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field
                    label="Daily budget"
                    inputMode="decimal"
                    value={draft.dailyBudget}
                    error={errors.dailyBudget}
                    onChange={(e) => onDraftChange({ ...draft, dailyBudget: e.target.value })}
                  />
                  <Field
                    label="Per-transaction max"
                    inputMode="decimal"
                    value={draft.perTxMax}
                    error={errors.perTxMax}
                    onChange={(e) => onDraftChange({ ...draft, perTxMax: e.target.value })}
                  />
                  <Field
                    label="Review above"
                    hint="Payments over this go to a person."
                    inputMode="decimal"
                    value={draft.approvalThreshold}
                    error={errors.approvalThreshold}
                    onChange={(e) =>
                      onDraftChange({ ...draft, approvalThreshold: e.target.value })
                    }
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" disabled={busy}>
                    Publish version {nextVersion}
                  </Button>
                  <Button variant="secondary" onClick={onCancel}>
                    Cancel
                  </Button>
                </div>
              </form>
            ) : null}

            {older.length > 0 ? (
              <details className="group glass-thin mt-4 rounded-2xl">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 text-sm font-semibold marker:hidden">
                  <span>Version history ({older.length} earlier)</span>
                  <span aria-hidden="true" className="transition group-open:rotate-180">
                    ▾
                  </span>
                </summary>
                <ul className="grid gap-3 border-t border-ink/5 p-3">
                  {older.map((version, index) => (
                    <li key={version.version} className="rounded-lg bg-brand-pearl/60 p-3">
                      <p className="text-sm font-semibold">
                        v{version.version}{" "}
                        <span className="font-normal text-brand-muted">
                          · {formatUtc(version.publishedAt)} · {version.note}
                        </span>
                      </p>
                      <p className="mt-1 text-xs text-brand-muted tabular-nums">
                        Daily {version.rules.dailyBudget} · per-tx {version.rules.perTxMax} ·
                        review above {version.rules.approvalThreshold} {version.rules.asset}
                      </p>
                      <div className="mt-2">
                        <PolicyChanges older={older[index + 1]} newer={version} />
                      </div>
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </Shell>
  );
}
