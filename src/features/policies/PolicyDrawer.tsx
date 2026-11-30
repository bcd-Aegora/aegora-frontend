"use client";

import { useState, type FormEvent } from "react";
import { Button, ButtonLink, Drawer, Notice } from "@/components/ui";
import { PolicyCard } from "./PolicyCard";
import type { Draft, DraftErrors } from "./policyDraft";
import type { RowState } from "./policyListing";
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
  busy: boolean;
  editing: boolean;
  draft: Draft;
  errors: DraftErrors;
  dirty: boolean;
  feedback: DrawerFeedback;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onDraftChange: (draft: Draft) => void;
  onPublish: (event: FormEvent<HTMLFormElement>) => void;
  onRetry: () => void;
  onClose: () => void;
};

/** One agent's policy in the shared console Drawer. Mount it per agent (key by agentId) so local state never leaks. */
export function PolicyDrawer({
  policy,
  state,
  canWrite,
  busy,
  editing,
  draft,
  errors,
  dirty,
  feedback,
  onStartEdit,
  onCancelEdit,
  onDraftChange,
  onPublish,
  onRetry,
  onClose,
}: Props) {
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  /** Closing with unsaved edits asks first; otherwise it closes straight away. */
  const requestClose = () => {
    if (editing && dirty) setConfirmingDiscard(true);
    else onClose();
  };

  return (
    <Drawer label={`Policy for ${policy.agentName}`} width="lg" onRequestClose={requestClose} onClosed={onClose}>
      <div className="p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="text-xs font-semibold tracking-wide text-brand-muted uppercase">Policy details</p>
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
          <Notice tone="warning" className="mb-4">
            <p>You have unsaved changes. Close and discard them?</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button onClick={onClose}>Discard changes</Button>
              <Button variant="secondary" onClick={() => setConfirmingDiscard(false)}>
                Keep editing
              </Button>
            </div>
          </Notice>
        ) : null}

        {feedback ? (
          <Notice tone={feedback.tone} className="mb-4">
            {feedback.text}
          </Notice>
        ) : null}

        {state?.kind === "loading" ? (
          <Notice tone="info">Loading this agent&apos;s policy…</Notice>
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
            embedded
            policy={policy}
            isEditing={editing}
            busy={busy}
            canWrite={canWrite}
            draft={draft}
            errors={errors}
            onStartEdit={onStartEdit}
            onCancel={onCancelEdit}
            onDraftChange={onDraftChange}
            onPublish={onPublish}
          />
        )}
      </div>
    </Drawer>
  );
}
