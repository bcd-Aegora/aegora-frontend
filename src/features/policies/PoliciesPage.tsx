"use client";

import { FormEvent, useState } from "react";
import {
  Button,
  Card,
  Facts,
  Field,
  Notice,
  PageHeader,
  StatusBadge,
  type StatusTone,
  Term, EmptyState } from "@/components/ui";
import { formatUtc, shortHash, toNumber } from "@/lib/format";
import { LimitScale } from "./LimitScale";
import { INITIAL_POLICIES } from "./mockPolicies";
import type { AgentPolicy, PolicyRules, PolicyVersion } from "./types";

type Draft = { dailyBudget: string; perTxMax: string; approvalThreshold: string };
type DraftErrors = Partial<Record<keyof Draft, string>>;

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

function ruleFacts(rules: PolicyRules) {
  return [
    { label: "Daily budget", value: `${rules.dailyBudget} ${rules.asset}` },
    { label: "Per-transaction max", value: `${rules.perTxMax} ${rules.asset}` },
    { label: "Review above", value: `${rules.approvalThreshold} ${rules.asset}` },
    { label: "Asset · network", value: `${rules.asset} · ${rules.network}` },
    { label: "Providers", value: rules.providerRule },
    { label: "Categories", value: rules.categories },
    { label: "Velocity", value: rules.velocityLimit },
    { label: "Expires", value: formatUtc(rules.expiresAt) },
  ];
}

function validate(draft: Draft): DraftErrors {
  const errors: DraftErrors = {};
  (Object.keys(draft) as (keyof Draft)[]).forEach((key) => {
    if (!/^\d+(\.\d{1,6})?$/.test(draft[key].trim()) || toNumber(draft[key]) <= 0) {
      errors[key] = "Enter an amount above 0, e.g. 5.00.";
    }
  });
  return errors;
}

export function PoliciesPage() {
  const [policies, setPolicies] = useState<AgentPolicy[]>(INITIAL_POLICIES);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>({ dailyBudget: "", perTxMax: "", approvalThreshold: "" });
  const [errors, setErrors] = useState<DraftErrors>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const startEdit = (policy: AgentPolicy) => {
    const current = policy.versions[0].rules;
    setDraft({
      dailyBudget: current.dailyBudget,
      perTxMax: current.perTxMax,
      approvalThreshold: current.approvalThreshold,
    });
    setErrors({});
    setFeedback(null);
    setEditing(policy.agentId);
  };

  const publish = (event: FormEvent<HTMLFormElement>, policy: AgentPolicy) => {
    event.preventDefault();
    const found = validate(draft);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const latest = policy.versions[0];
    const next: PolicyVersion = {
      version: latest.version + 1,
      status: "ACTIVE",
      publishedAt: new Date().toISOString(),
      publishedBy: "you (demo)",
      hash: "pending — computed by the backend",
      anchored: false,
      note: "Published from the console (demo).",
      rules: {
        ...latest.rules,
        dailyBudget: draft.dailyBudget.trim(),
        perTxMax: draft.perTxMax.trim(),
        approvalThreshold: draft.approvalThreshold.trim(),
      },
    };
    setPolicies((current) =>
      current.map((item) =>
        item.agentId === policy.agentId
          ? {
              ...item,
              versions: [next, ...item.versions.map((v) => ({ ...v, status: "SUPERSEDED" as const }))],
            }
          : item,
      ),
    );
    setEditing(null);
    setFeedback(
      `${policy.agentName}: version ${next.version} is now active. Version ${latest.version} is kept unchanged in history. Demo only: nothing was saved.`,
    );
  };

  return (
    <section className="space-y-6">
      <PageHeader
        title="Policies"
        description={<>A <Term id="policy" /> is the spending rules for one agent. Every change is saved as a new <Term id="policy-version" />, never edited in place.</>}
        next="Check the strip to see where a payment lands, then publish a new version if a limit is wrong."
        eyebrow={<StatusBadge tone="neutral">Demo data · changes are not saved</StatusBadge>}
      />

      <div className="min-h-5" aria-live="polite">
        {feedback ? <Notice tone="success">{feedback}</Notice> : null}
      </div>

      {policies.length === 0 ? (
        <EmptyState title="No policies yet" description="A policy is created for each agent. Create an agent first, then set its limits here." />
      ) : (
      <ul className="space-y-4">
        {policies.map((policy) => {
          const [current, ...older] = policy.versions;
          const editable = policy.agentStatus !== "REVOKED";
          const isEditing = editing === policy.agentId;
          return (
            <li key={policy.agentId}>
              <Card>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-xl font-semibold tracking-tight">{policy.agentName}</h2>
                      <StatusBadge tone={AGENT_TONE[policy.agentStatus]}>
                        {AGENT_LABEL[policy.agentStatus]}
                      </StatusBadge>
                      <StatusBadge tone={VERSION_TONE[current.status]}>
                        {`v${current.version} ${current.status === "ACTIVE" ? "active" : "retired"}`}
                      </StatusBadge>
                    </div>
                    <p className="mt-1 text-sm text-brand-muted">
                      Published {formatUtc(current.publishedAt)} by {current.publishedBy}. {current.note}
                    </p>
                  </div>
                  {editable && !isEditing ? (
                    <Button variant="secondary" onClick={() => startEdit(policy)} aria-label={`Publish a new version for ${policy.agentName}`}>
                      New version…
                    </Button>
                  ) : null}
                </div>

                {editable ? <LimitScale rules={current.rules} /> : null}

                <div className="mt-4">
                  <Facts columns={3} items={ruleFacts(current.rules)} />
                </div>

                <p className="mt-4 text-xs text-brand-muted">
                  Policy hash <code className="font-mono">{shortHash(current.hash)}</code>
                  {current.anchored ? " · committed on-chain as evidence" : " · not yet committed on-chain"}
                </p>

                {!editable ? (
                  <Notice className="mt-4">
                    {policy.agentName} is revoked, so its policy is retired and cannot be changed.
                  </Notice>
                ) : null}

                {isEditing ? (
                  <form
                    onSubmit={(event) => publish(event, policy)}
                    noValidate
                    className="mt-4 grid gap-4 glass-thin rounded-2xl p-4"
                  >
                    <div>
                      <p className="text-sm font-semibold">
                        Publish version {current.version + 1} for {policy.agentName}
                      </p>
                      <p className="mt-1 text-sm text-brand-muted">
                        Requests evaluated after you publish use the new version. Earlier decisions keep
                        citing the version that decided them. The backend validates and enforces these
                        limits ({current.rules.asset} on {current.rules.network}).
                      </p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <Field
                        label="Daily budget"
                        inputMode="decimal"
                        value={draft.dailyBudget}
                        error={errors.dailyBudget}
                        onChange={(e) => setDraft({ ...draft, dailyBudget: e.target.value })}
                      />
                      <Field
                        label="Per-transaction max"
                        inputMode="decimal"
                        value={draft.perTxMax}
                        error={errors.perTxMax}
                        onChange={(e) => setDraft({ ...draft, perTxMax: e.target.value })}
                      />
                      <Field
                        label="Review above"
                        hint="Payments over this go to a person."
                        inputMode="decimal"
                        value={draft.approvalThreshold}
                        error={errors.approvalThreshold}
                        onChange={(e) => setDraft({ ...draft, approvalThreshold: e.target.value })}
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button type="submit">Publish version {current.version + 1}</Button>
                      <Button variant="secondary" onClick={() => setEditing(null)}>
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
                    <ul className="grid gap-3 border-t border-brand-indigo/10 p-3">
                      {older.map((version) => (
                        <li key={version.version} className="rounded-lg bg-brand-pearl/60 p-3">
                          <p className="text-sm font-semibold">
                            v{version.version}{" "}
                            <span className="font-normal text-brand-muted">
                              · {formatUtc(version.publishedAt)} · {version.note}
                            </span>
                          </p>
                          <p className="mt-1 text-xs text-brand-muted tabular-nums">
                            Daily {version.rules.dailyBudget} · per-tx {version.rules.perTxMax} · review above{" "}
                            {version.rules.approvalThreshold} {version.rules.asset}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </details>
                ) : null}
              </Card>
            </li>
          );
        })}
      </ul>
      )}
    </section>
  );
}
