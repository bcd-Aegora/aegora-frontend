"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button, Facts, Field, Notice } from "@/components/ui";
import type { ApiPolicyRules } from "@/lib/api/types";
import { LimitScale } from "./LimitScale";
import { applyDraft, ruleFacts, type Draft, type DraftErrors } from "./policyDraft";
import { canDrawScale, carriedFacts, hasLimitChange, limitRows, LIMITS } from "./policyReview";
import type { AgentPolicy } from "./types";

const HELP: Record<keyof Draft, string> = {
  dailyBudget: "The most this agent can spend in a day.",
  perTxMax: "The largest single payment.",
  approvalThreshold: "Payments over this go to a person.",
};

/** Rules a new version keeps (or, for the first one, gets) that this form does not edit. */
const UNEDITED = new Set(["providerRule", "categories", "velocityLimit", "expiresAt"]);

type Props = {
  policy: AgentPolicy;
  /** The API rules the new version is built on; null in demo mode, where publishing stays in the browser. */
  basedOn: ApiPolicyRules | null;
  busy: boolean;
  draft: Draft;
  errors: DraftErrors;
  onDraftChange: (draft: Draft) => void;
  /** Checks the amounts' format; true means the review step can open. */
  onValidate: () => boolean;
  onPublish: () => void;
  onCancel: () => void;
};

/** Publishing in two steps: enter the limits, then confirm what changes before anything is sent. */
export function PublishPolicyForm({
  policy,
  basedOn,
  busy,
  draft,
  errors,
  onDraftChange,
  onValidate,
  onPublish,
  onCancel,
}: Props) {
  const current = policy.versions[0];
  const { rules } = current;
  const isFirst = current.version === 0;
  const nextVersion = isFirst ? 1 : current.version + 1;
  const changed = isFirst || hasLimitChange(rules, draft);

  const [step, setStep] = useState<"edit" | "review">("edit");
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Each step announces itself by taking focus: the first field, then the review heading. Deferred a
  // frame so the drawer's dialog is open (and done focusing itself) when the form mounts with it.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const target = step === "edit" ? formRef.current?.querySelector("input") : headingRef.current;
      target?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [step]);

  const review = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (changed && onValidate()) setStep("review");
  };

  if (step === "edit") {
    return (
      <form ref={formRef} onSubmit={review} noValidate className="grid gap-4">
        <div>
          <h3 className="font-display text-lg font-semibold tracking-tight">
            {isFirst ? "Set the first rules" : "Change limits"}
          </h3>
          <p className="mt-1 text-sm text-brand-muted">
            Step 1 of 2. Amounts are in {rules.asset} on {rules.network}. Nothing is published until you
            confirm on the next step.
          </p>
        </div>
        {LIMITS.map(({ key, label }) => (
          <Field
            key={key}
            label={label}
            hint={`${HELP[key]} ${isFirst ? "Starts at a suggested value." : `Currently ${rules[key]} ${rules.asset}.`}`}
            inputMode="decimal"
            autoComplete="off"
            className="pr-16 tabular-nums"
            trailing={<span className="pr-2 text-sm font-semibold text-brand-muted">{rules.asset}</span>}
            value={draft[key]}
            error={errors[key]}
            onChange={(e) => onDraftChange({ ...draft, [key]: e.target.value })}
          />
        ))}
        {!changed ? <p className="text-sm text-brand-muted">Change at least one limit to continue.</p> : null}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={!changed}>
            {isFirst ? "Review rules" : "Review changes"}
          </Button>
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </form>
    );
  }

  const next = applyDraft(rules, draft);
  const rows = limitRows(rules, draft);
  const unedited = basedOn ? carriedFacts(basedOn) : ruleFacts(rules).filter((fact) => UNEDITED.has(fact.key));

  return (
    <div className="grid gap-4">
      <div>
        <h3 ref={headingRef} tabIndex={-1} className="font-display text-lg font-semibold tracking-tight outline-none">
          Review version {nextVersion} for {policy.agentName}
        </h3>
        <p className="mt-1 text-sm text-brand-muted">
          Step 2 of 2. {rules.asset} on {rules.network}.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-ink/10 bg-white">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">
            {isFirst ? "Limits in the first version" : `Limits now and in version ${nextVersion}`}
          </caption>
          <thead className="text-xs text-brand-muted">
            <tr>
              <th scope="col" className="px-3 py-2 font-semibold">Limit</th>
              {isFirst ? null : <th scope="col" className="px-3 py-2 font-semibold">Now</th>}
              <th scope="col" className="px-3 py-2 font-semibold">New</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10 border-t border-ink/10">
            {rows.map((row) => (
              <tr key={row.key}>
                <th scope="row" className="px-3 py-2.5 font-normal text-brand-muted">{row.label}</th>
                {isFirst ? null : <td className="px-3 py-2.5 tabular-nums">{row.before}</td>}
                <td className="px-3 py-2.5 tabular-nums">
                  {isFirst || row.changed ? (
                    <span className="font-semibold">{row.after}</span>
                  ) : (
                    <span className="text-brand-muted">Unchanged</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {canDrawScale(next) ? (
        <LimitScale rules={next} />
      ) : (
        <Notice tone="warning">
          The review limit is not below the per-payment max, so there is no range in which a payment goes to
          a person. Check the amounts before publishing.
        </Notice>
      )}

      <div>
        <p className="mb-2 text-xs font-semibold tracking-wide text-brand-muted uppercase">
          {isFirst ? "Also set by version 1" : "Staying the same"}
        </p>
        <Facts items={unedited} />
      </div>

      <p className="text-sm leading-relaxed">
        Requests evaluated after you publish use version {nextVersion}. Earlier decisions keep citing the
        version that decided them.
        {policy.agentStatus === "PAUSED" ? " This agent is paused, so payments stay refused until it is resumed." : ""}
        {basedOn ? "" : " This is demo data, so nothing is sent."}
      </p>

      <div className="flex flex-wrap gap-2">
        <Button disabled={busy} onClick={onPublish}>
          {busy ? "Publishing…" : `Publish version ${nextVersion}`}
        </Button>
        <Button variant="secondary" disabled={busy} onClick={() => setStep("edit")}>
          Back
        </Button>
      </div>
    </div>
  );
}
