"use client";

import { useEffect, useRef, useState } from "react";
import { Button, ButtonLink, Modal, Notice } from "@/components/ui";
import type { ApiPolicyRules } from "@/lib/api/types";
import { PolicyCard } from "./PolicyCard";
import type { Draft, DraftErrors } from "./policyDraft";
import type { RowState } from "./policyListing";
import { PublishPolicyForm } from "./PublishPolicyForm";
import type { AgentPolicy } from "./types";

export type ModalFeedback = {
  tone: "success" | "danger" | "info" | "warning";
  text: string;
} | null;

/** @deprecated Use ModalFeedback. Kept so older imports keep typechecking during the rename. */
export type DrawerFeedback = ModalFeedback;

type Props = {
  workspaceId?: string;
  policy: AgentPolicy;
  state: RowState | undefined;
  /** UX only; the backend still enforces policies:write. */
  canWrite: boolean;
  /** The API rules a new version would be built on; null in demo mode. */
  basedOn: ApiPolicyRules | null;
  /** A publish for this agent is in flight. */
  busy: boolean;
  editing: boolean;
  draft: Draft;
  errors: DraftErrors;
  dirty: boolean;
  feedback: ModalFeedback;
  /** Just-created agent: frame this as the first budget, not an ordinary edit. */
  firstRules?: boolean;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onDraftChange: (draft: Draft) => void;
  onValidate: () => boolean;
  onPublish: () => void;
  onRetry: () => void;
  onClose: () => void;
};

/** Brings a message that has just appeared into view, wherever the panel is scrolled to. */
function useReveal(value: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (value) ref.current?.scrollIntoView({ block: "nearest" });
  }, [value]);
  return ref;
}

/** One agent's rules in the shared console Modal. Mount it per agent (key by agentId) so local state never leaks. */
export function PolicyModal({
  workspaceId,
  policy,
  state,
  canWrite,
  basedOn,
  busy,
  editing,
  draft,
  errors,
  dirty,
  feedback,
  firstRules = false,
  onStartEdit,
  onCancelEdit,
  onDraftChange,
  onValidate,
  onPublish,
  onRetry,
  onClose,
}: Props) {
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  const discardRef = useReveal(confirmingDiscard);
  const feedbackRef = useReveal(feedback);

  /**
   * Closing with unsaved edits asks first. While a publish is in flight the panel stays: it can no
   * longer be discarded, and the API client gives up on a request after a few seconds.
   */
  const requestClose = () => {
    if (busy) return;
    if (editing && dirty) setConfirmingDiscard(true);
    else onClose();
  };
  /** Any step forward or back in the form answers an unanswered "discard?" question. */
  const andDismiss = (action: () => void) => () => {
    setConfirmingDiscard(false);
    action();
  };

  return (
    <Modal
      label={firstRules ? `Set first spending rules for ${policy.agentName}` : `Spending rules for ${policy.agentName}`}
      width="lg"
      onRequestClose={requestClose}
      onClosed={onClose}
    >
      <div className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wide text-brand-muted uppercase">
              {firstRules ? "First spending rules" : "Spending rules"}
            </p>
            <p className="mt-1 truncate font-display text-lg font-semibold tracking-tight text-ink sm:text-xl">
              {policy.agentName}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
            {!editing ? (
              <ButtonLink href={`/agents/${policy.agentId}`} variant="ghost">
                View agent
              </ButtonLink>
            ) : null}
            <Button variant="secondary" disabled={busy} onClick={requestClose}>
              Close
            </Button>
          </div>
        </div>

        {firstRules && editing && !busy ? (
          <Notice tone="info">
            <strong className="font-semibold">{policy.agentName}</strong> is created. Set its daily budget and review
            threshold so it can ask to pay — until then, nothing it requests can settle.
          </Notice>
        ) : null}

        {confirmingDiscard && editing && !busy ? (
          <div ref={discardRef}>
            <Notice tone="warning">
              <p>You have unsaved changes. Close and discard them?</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button onClick={onClose}>Discard changes</Button>
                <Button variant="secondary" onClick={() => setConfirmingDiscard(false)}>
                  Keep editing
                </Button>
              </div>
            </Notice>
          </div>
        ) : null}

        {feedback ? (
          <div ref={feedbackRef}>
            <Notice tone={feedback.tone}>
  <p>{feedback.text}</p>
  {feedback.tone === "success" &&
    !editing &&
    basedOn &&
    policy.versions[0]?.version === 1 &&
    policy.versions[0]?.status === "ACTIVE" && (
      <div className="mt-3 space-y-3">
        <p>
          Your first spending rules are published.
          Continue to your agent to finish setup.
        </p>
        <ButtonLink href={`/agents/${policy.agentId}`}>
          Continue agent setup
        </ButtonLink>
      </div>
    )}
</Notice>
          </div>
        ) : null}

        {state?.kind === "loading" ? (
          <Notice tone="info">Loading this agent&apos;s spending rules…</Notice>
        ) : state?.kind === "failed" ? (
          <Notice tone={state.failure.tone}>
            <p>{state.failure.text}</p>
            {state.failure.retryable ? (
              <Button variant="secondary" className="mt-2" onClick={onRetry}>
                Try again
              </Button>
            ) : null}
          </Notice>
        ) : (
          <PolicyCard
            policy={policy}
            canWrite={canWrite}
            hideTitle
            onStartEdit={andDismiss(onStartEdit)}
            form={
              editing ? (
                <PublishPolicyForm
                  workspaceId={workspaceId}
                  policy={policy}
                  basedOn={basedOn}
                  busy={busy}
                  draft={draft}
                  errors={errors}
                  onDraftChange={onDraftChange}
                  onValidate={onValidate}
                  onPublish={andDismiss(onPublish)}
                  onCancel={andDismiss(onCancelEdit)}
                />
              ) : null
            }
          />
        )}
      </div>
    </Modal>
  );
}
