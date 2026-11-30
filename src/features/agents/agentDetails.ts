import { validateAgentName } from "./agentName";
import type { Agent } from "./types";

export const MAX_WALLET_LABEL_LENGTH = 120;

/** The editable, public fields of an agent. Status has its own controls. */
export type DetailsDraft = { name: string; walletLabel: string; walletAddress: string };
export type DetailsErrors = Partial<Record<keyof DetailsDraft, string>>;
export type DetailsPatch = { name?: string; walletLabel?: string; walletAddress?: string | null };

const ADDRESS = /^0x[0-9a-fA-F]{40}$/;
/** 64 hex characters is the shape of a private key. It must never be sent anywhere. */
const PRIVATE_KEY = /(^|[^0-9a-fA-F])(0x)?[0-9a-fA-F]{64}($|[^0-9a-fA-F])/;
const PRIVATE_KEY_WARNING =
  "That looks like a private key. Never paste it here. Use the public address instead.";

export function draftFrom(agent: Agent): DetailsDraft {
  return { name: agent.name, walletLabel: agent.walletLabel, walletAddress: agent.walletAddress ?? "" };
}

/**
 * UX checks only: the backend decides what it accepts. `otherNames` excludes this agent. A name that
 * still matches `currentName` is left alone, so an existing duplicate or long name never blocks
 * editing the wallet fields.
 */
export function validateDetails(
  draft: DetailsDraft,
  otherNames: readonly string[],
  currentName?: string,
): DetailsErrors {
  const errors: DetailsErrors = {};

  if (draft.name.trim() !== currentName) {
    const name = validateAgentName(draft.name, otherNames);
    if (!name.valid) errors.name = name.message ?? "Name the agent (at least 2 characters).";
  }

  const label = draft.walletLabel.trim();
  if (PRIVATE_KEY.test(label)) errors.walletLabel = PRIVATE_KEY_WARNING;
  else if (label === "") errors.walletLabel = "Give the wallet a short label.";
  else if (label.length > MAX_WALLET_LABEL_LENGTH) {
    errors.walletLabel = `Keep the label to ${MAX_WALLET_LABEL_LENGTH} characters or fewer.`;
  }

  const address = draft.walletAddress.trim();
  if (PRIVATE_KEY.test(address)) errors.walletAddress = PRIVATE_KEY_WARNING;
  else if (address !== "" && !ADDRESS.test(address)) {
    errors.walletAddress = "A public address is 0x followed by 40 letters and numbers (42 characters).";
  }

  return errors;
}

/** Only what changed, so an edit never overwrites fields the person did not touch. */
export function detailsPatch(agent: Agent, draft: DetailsDraft): DetailsPatch {
  const patch: DetailsPatch = {};
  const name = draft.name.trim();
  const label = draft.walletLabel.trim();
  const address = draft.walletAddress.trim();
  if (name !== agent.name) patch.name = name;
  if (label !== agent.walletLabel) patch.walletLabel = label;
  if (address !== (agent.walletAddress ?? "")) patch.walletAddress = address === "" ? null : address;
  return patch;
}
