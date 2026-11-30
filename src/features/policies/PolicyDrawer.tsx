"use client";

import { useEffect, useRef, useState } from "react";
import { Button, ButtonLink, Drawer, Notice } from "@/components/ui";
import { PolicyCard } from "./PolicyCard";
import type { Draft, DraftErrors } from "./policyDraft";
import type { RowState } from "./policyListing";
import { PublishPolicyForm } from "./PublishPolicyForm";
import type { AgentPolicy } from "./types";

export type DrawerFeedback = {
  tone: "success" | "danger" | "info" | "warning";
  text: string;
} | null;

type Props = {
  policy: AgentPolicy;
  state: RowState | undefined;
  /** UX only; the backend still enforces policies:write. */
  canWrite: boolean;
  live: boolean;
  busy: boolean;
  editing: boolean;
  draft: Draft;
  errors: DraftErrors;
  dirty: boolean;
  feedback: DrawerFeedback;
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

/** One agent's rules in the shared console Drawer. Mount it per agent (key by agentId) so local state never leaks. */
export function PolicyDrawer({
  policy,
  state,
  canWrite,
  live,
  busy,
  editing,
  draft,
  errors,
  dirty,
  feedback,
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

  /** Closing with unsaved edits asks first; otherwise it closes straight away. */
  const requestClose = () => {
    if (editing && dirty) setConfirmingDiscard(true);
    else onClose();
  };

  return (
    <Drawer label={`Spending rules for ${policy.agentName}`} width="lg" onRequestClose={requestClose} onClosed={onClose}>
      <div className="p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="text-xs font-semibold tracking-wide text-brand-muted uppercase">Spending rules</p>
          <div className="flex flex-wrap items-center gap-2">
            {/* The way back for someone who came from an agent to set its rules. */}
            {!editing ? (
              <ButtonLink href={`/agents/${policy.agentId}`} variant="ghost">
                View agent
              </ButtonLink>
            ) : null}
            <Button variant="secondary" onClick={requestClose}>
              Close
            </Button>
          </div>
        </div>

        {confirmingDiscard ? (
          <div ref={discardRef}>
            <Notice tone="warning" className="mb-4">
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
            <Notice tone={feedback.tone} className="mb-4">
              {feedback.text}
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
            onStartEdit={onStartEdit}
            form={
              editing ? (
                <PublishPolicyForm
                  policy={policy}
                  live={live}
                  busy={busy}
                  draft={draft}
                  errors={errors}
                  onDraftChange={onDraftChange}
                  onValidate={onValidate}
                  onPublish={onPublish}
                  onCancel={onCancelEdit}
                />
              ) : null
            }
          />
        )}
      </div>
    </Drawer>
  );
}
