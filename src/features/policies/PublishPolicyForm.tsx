"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Button, Facts, Field, Notice } from "@/components/ui";
import type { ApiPolicyRules } from "@/lib/api/types";
import { LimitScale } from "./LimitScale";
import { DryRunSimulator } from "./DryRunSimulator";
import { applyDraft, ruleFacts, validate, type Draft, type DraftErrors } from "./policyDraft";
import { canDrawScale, carriedFacts, hasLimitChange, limitRows, LIMITS } from "./policyReview";
import type { AgentPolicy } from "./types";

/** Rules a new version keeps (or, for the first one, gets) that this form does not edit. */
const UNEDITED = new Set(["providerRule", "categories", "expiresAt"]);

const STEPS = ["Limits", "Review"] as const;

const POLICY_PRESETS: ReadonlyArray<{ label: string; draft: Draft }> = [
  {
    label: "Strict sandbox",
    draft: { dailyBudget: "25.00", perTxMax: "10.00", approvalThreshold: "5.00", velocity: "10" },
  },
  {
    label: "Standard ops",
    draft: { dailyBudget: "500.00", perTxMax: "100.00", approvalThreshold: "25.00", velocity: "30" },
  },
  {
    label: "High volume",
    draft: { dailyBudget: "5000.00", perTxMax: "1000.00", approvalThreshold: "250.00", velocity: "100" },
  },
];

type Props = {
  workspaceId?: string;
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

function StepProgress({ current }: { current: 0 | 1 }) {
  return (
    <ol aria-label="Publish steps" className="grid grid-cols-2 gap-2">
      {STEPS.map((label, index) => {
        const active = current === index;
        const done = index < current;
        return (
          <li
            key={label}
            aria-current={active ? "step" : undefined}
            className={`rounded-xl px-3 py-2 text-sm ${
              active
                ? "bg-brand-fill text-brand-on-fill"
                : done
                  ? "bg-brand-ice text-ink"
                  : "bg-brand-pearl text-brand-muted"
            }`}
          >
            <span className="block text-xs opacity-80">
              {index + 1} of 2{done ? " · done" : ""}
            </span>
            <span className="font-semibold">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

function ActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-5 mt-1 border-t border-ink/10 bg-surface px-5 py-3 backdrop-blur-sm sm:-mx-6 sm:px-6">
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

/** Publishing in two steps: enter the limits, then confirm what changes before anything is sent. */
export function PublishPolicyForm({
  workspaceId,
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
  // frame so the modal dialog is open (and done focusing itself) when the form mounts with it.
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

  const draftValid = Object.keys(validate(draft)).length === 0;
  const preview = draftValid ? applyDraft(rules, draft) : null;
  const showPreview = preview !== null && canDrawScale(preview);

  if (step === "edit") {
    return (
      <form ref={formRef} onSubmit={review} noValidate className="grid gap-4">
        <StepProgress current={0} />
        <div>
          <h3 className="font-display text-lg font-semibold tracking-tight">
            {isFirst ? "Set the first rules" : "Change limits"}
          </h3>
          <p className="mt-1 text-sm text-brand-muted">
            Amounts are in {rules.asset} on {rules.network}. Nothing is published until you confirm.
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-brand-muted">Presets:</span>
            {POLICY_PRESETS.map((preset) => (
              <Button
                key={preset.label}
                type="button"
                variant="secondary"
                className="!min-h-8 !px-2.5 !py-1 !text-xs"
                onClick={() => onDraftChange(preset.draft)}
              >
                {preset.label}
              </Button>
            ))}
          </div>
        </div>
        {LIMITS.map((limit) => (
          <Field
            key={limit.key}
            label={limit.label}
            hint={`${limit.hint} ${
              isFirst ? "Starts at a suggested value." : `Currently ${limit.format(limit.current(rules), rules)}.`
            }`}
            inputMode={limit.inputMode}
            autoComplete="off"
            className={limit.fieldClassName}
            trailing={<span className="pr-2 text-sm font-semibold text-brand-muted">{limit.unit(rules)}</span>}
            value={draft[limit.key]}
            error={errors[limit.key]}
            onChange={(e) => onDraftChange({ ...draft, [limit.key]: e.target.value })}
          />
        ))}
        {showPreview && preview ? (
          <div className="rounded-2xl bg-brand-pearl/80 p-3">
            <p className="mb-2 text-xs font-semibold tracking-wide text-brand-muted uppercase">Preview</p>
            <LimitScale rules={preview} />
          </div>
        ) : null}
        {!changed ? <p className="text-sm text-brand-muted">Change at least one limit to continue.</p> : null}
        <ActionBar>
          <Button type="submit" disabled={!changed}>
            {isFirst ? "Review rules" : "Review changes"}
          </Button>
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        </ActionBar>
      </form>
    );
  }

  const next = applyDraft(rules, draft);
  const rows = limitRows(rules, draft);
  const unedited = basedOn ? carriedFacts(basedOn) : ruleFacts(rules).filter((fact) => UNEDITED.has(fact.key));

  return (
    <div className="grid gap-4">
      <StepProgress current={1} />
      <div>
        <h3
          ref={headingRef}
          tabIndex={-1}
          className="font-display text-lg font-semibold tracking-tight outline-none"
        >
          Review version {nextVersion}
        </h3>
        <p className="mt-1 text-sm text-brand-muted">
          {rules.asset} on {rules.network}. Confirm the limits before publishing.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-ink/10 bg-white">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">
            {isFirst ? "Limits in the first version" : `Limits now and in version ${nextVersion}`}
          </caption>
          <thead className="text-xs text-brand-muted">
            <tr>
              <th scope="col" className="px-3 py-2 font-semibold">
                Limit
              </th>
              {isFirst ? null : (
                <th scope="col" className="px-3 py-2 font-semibold">
                  Now
                </th>
              )}
              <th scope="col" className="px-3 py-2 font-semibold">
                New
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10 border-t border-ink/10">
            {rows.map((row) => (
              <tr key={row.key}>
                <th scope="row" className="px-3 py-2.5 font-normal text-brand-muted">
                  {row.label}
                </th>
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

      {basedOn && workspaceId ? (
        <DryRunSimulator
          workspaceId={workspaceId}
          basedOn={basedOn}
          draft={draft}
          asset={rules.asset}
        />
      ) : null}

      <p className="text-sm leading-relaxed">
        Requests evaluated after you publish use version {nextVersion}. Earlier decisions keep citing the
        version that decided them.
        {policy.agentStatus === "PAUSED" ? " This agent is paused, so payments stay refused until it is resumed." : ""}
        {basedOn ? "" : " This is demo data, so nothing is sent."}
      </p>

      <ActionBar>
        <Button disabled={busy} onClick={onPublish}>
          {busy ? "Publishing…" : `Publish version ${nextVersion}`}
        </Button>
        <Button variant="secondary" disabled={busy} onClick={() => setStep("edit")}>
          Back
        </Button>
      </ActionBar>
    </div>
  );
}
