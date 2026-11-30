"use client";

import { type FormEvent, useState } from "react";
import { Button, Card, Field, SectionHeading } from "@/components/ui";
import {
  MAX_WALLET_LABEL_LENGTH,
  detailsPatch,
  draftFrom,
  validateDetails,
  type DetailsDraft,
  type DetailsErrors,
  type DetailsPatch,
} from "./agentDetails";
import { MAX_NAME_LENGTH } from "./agentName";
import type { Agent } from "./types";

type Props = {
  agent: Agent;
  /** Names used by other agents, for the duplicate check. */
  otherNames: readonly string[];
  /** Resolves with a message when the save failed, or null when it worked. */
  onSave: (patch: DetailsPatch) => Promise<string | null>;
  onClose: () => void;
};

/** Rename an agent or associate its public wallet address. Status is never changed here. */
export function AgentDetailsForm({ agent, otherNames, onSave, onClose }: Props) {
  const [draft, setDraft] = useState<DetailsDraft>(() => draftFrom(agent));
  const [errors, setErrors] = useState<DetailsErrors>({});
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const changed = Object.keys(detailsPatch(agent, draft)).length > 0;

  const set = (key: keyof DetailsDraft) => (value: string) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setFailure(null);
    // A pasted private key is flagged at once; other problems wait for Save.
    const next = validateDetails({ ...draft, [key]: value }, otherNames, agent.name)[key];
    setErrors((current) => ({ ...current, [key]: next?.includes("private key") ? next : undefined }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = validateDetails(draft, otherNames, agent.name);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setSaving(true);
    const message = await onSave(detailsPatch(agent, draft));
    setSaving(false);
    if (message) setFailure(message);
    else onClose();
  };

  return (
    <Card tone="featured">
      <form
        id="agent-details-form"
        noValidate
        onSubmit={submit}
        onKeyDown={(event) => {
          if (event.key === "Escape" && !saving) {
            event.stopPropagation();
            onClose();
          }
        }}
        aria-label={`Edit details of ${agent.name}`}
        className="max-w-xl space-y-4"
      >
        <SectionHeading title="Edit details" hint="Public labels only. This does not change what the agent may spend." />
        <Field
          label="Agent name"
          name="name"
          autoFocus
          autoComplete="off"
          maxLength={MAX_NAME_LENGTH}
          value={draft.name}
          onChange={(event) => set("name")(event.target.value)}
          error={errors.name}
        />
        <Field
          label="Wallet label"
          name="walletLabel"
          autoComplete="off"
          maxLength={MAX_WALLET_LABEL_LENGTH}
          value={draft.walletLabel}
          onChange={(event) => set("walletLabel")(event.target.value)}
          error={errors.walletLabel}
        />
        <Field
          label="Public wallet address"
          name="walletAddress"
          autoComplete="off"
          spellCheck={false}
          placeholder="0x…"
          className="font-mono"
          value={draft.walletAddress}
          onChange={(event) => set("walletAddress")(event.target.value)}
          hint="Optional. The public address only. Never paste a private key or recovery phrase."
          error={errors.walletAddress}
        />
        {failure ? (
          <p role="alert" className="rounded-xl bg-bad-soft px-3.5 py-3 text-sm text-bad-ink">
            {failure}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={!changed || saving}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
          <Button variant="ghost" disabled={saving} onClick={onClose}>
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}
