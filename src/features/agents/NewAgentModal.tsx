"use client";

import type { FormEvent } from "react";
import { Button, Modal } from "@/components/ui";
import { NewAgentPanel } from "./NewAgentPanel";

type Props = {
  name: string;
  onNameChange: (name: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
  creating: boolean;
  disabled?: boolean;
  existingNames: readonly string[];
  fieldError?: string | null;
  submitError?: string | null;
};

/** Create flow when a fleet already exists — focused modal, same form as the empty-fleet panel. */
export function NewAgentModal({
  name,
  onNameChange,
  onSubmit,
  onClose,
  creating,
  disabled,
  existingNames,
  fieldError,
  submitError,
}: Props) {
  /** Escape / backdrop must not discard an in-flight create (same rule as Spending rules publish). */
  const requestClose = () => {
    if (!creating) onClose();
  };

  return (
    <Modal label="Register a new agent" width="md" onRequestClose={requestClose} onClosed={onClose}>
      <div className="flex items-start justify-between gap-3 border-b border-ink/5 px-5 pt-5 pb-3 sm:px-6 sm:pt-6">
        <p className="text-xs font-semibold tracking-wide text-brand-muted uppercase">Create</p>
        <Button variant="ghost" onClick={requestClose} disabled={creating}>
          Close
        </Button>
      </div>
      <NewAgentPanel
        name={name}
        onNameChange={onNameChange}
        onSubmit={onSubmit}
        onCancel={creating ? undefined : onClose}
        creating={creating}
        disabled={disabled}
        existingNames={existingNames}
        fieldError={fieldError}
        submitError={submitError}
        autoFocus
        surface="plain"
      />
    </Modal>
  );
}
