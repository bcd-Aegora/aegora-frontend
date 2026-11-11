"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button, Notice } from "@/components/ui";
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

/**
 * Right-side panel for one agent's policy. A native modal <dialog> supplies the focus trap, Escape and
 * backdrop. Mount it per agent (key by agentId) so local state never leaks between agents.
 */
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
  const ref = useRef<HTMLDialogElement>(null);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  // A modal dialog does not lock page scroll by itself.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  /** Closing with unsaved edits asks first; otherwise it closes straight away. */
  const requestClose = () => {
    if (editing && dirty) setConfirmingDiscard(true);
    else onClose();
  };

  /**
   * Safety net for closes the browser performs without going through onCancel (for example a
   * second Escape press without user activation). Those skip requestClose, so the parent is told
   * here. Does not re-open the dialog.
   */
  const handleNativeClose = () => {
    if (!ref.current?.open) onClose();
  };

  return (
    <dialog
      ref={ref}
      aria-label={`Policy for ${policy.agentName}`}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClose={handleNativeClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-[40rem] overflow-y-auto border-l border-white/60 bg-brand-pearl p-0 text-ink shadow-2xl backdrop:bg-black/40"
    >
      <div className="p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="text-xs font-semibold tracking-wide text-brand-muted uppercase">Policy details</p>
          <Button variant="secondary" onClick={requestClose}>
            Close
          </Button>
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
    </dialog>
  );
}
