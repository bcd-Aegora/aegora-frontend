/**
 * Form helpers for the REVIEW approver set. Input shape and copy only: the API normalises addresses,
 * enforces the threshold and decides what is allowed, so nothing here is authoritative.
 */

/** Mirrors the backend's upper bound so the form can refuse an oversized set before sending it. */
export const MAX_APPROVERS = 16;

const ADDRESS_PATTERN = /^0x[0-9a-fA-F]{40}$/;

export type ParsedApprovers = { ok: true; addresses: string[] } | { ok: false; error: string };

/**
 * Splits the textarea on new lines, commas, semicolons or spaces. Checks shape and duplicates only;
 * the returned addresses keep the spelling the owner typed.
 */
export function parseApproverAddresses(text: string): ParsedApprovers {
  const tokens = text
    .split(/[\s,;]+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 0);

  if (tokens.length === 0) {
    return { ok: false, error: "Add at least one approver address." };
  }

  const seen = new Set<string>();
  const addresses: string[] = [];
  for (const token of tokens) {
    if (!ADDRESS_PATTERN.test(token)) {
      return {
        ok: false,
        error: `"${token}" is not an Ethereum address. It must be 0x followed by 40 hex characters.`,
      };
    }
    const key = token.toLowerCase();
    if (seen.has(key)) {
      return { ok: false, error: `${token} is listed more than once.` };
    }
    seen.add(key);
    addresses.push(token);
  }

  if (addresses.length > MAX_APPROVERS) {
    return { ok: false, error: `Use at most ${MAX_APPROVERS} approvers. You entered ${addresses.length}.` };
  }
  return { ok: true, addresses };
}

export type ParsedThreshold = { ok: true; threshold: number } | { ok: false; error: string };

/** A whole number from 1 up to the number of approvers. */
export function parseThreshold(text: string, approverCount: number): ParsedThreshold {
  const trimmed = text.trim();
  const value = Number(trimmed);
  if (!/^\d+$/.test(trimmed) || !Number.isSafeInteger(value) || value < 1 || value > approverCount) {
    return { ok: false, error: `Enter a whole number from 1 to ${approverCount}.` };
  }
  return { ok: true, threshold: value };
}

/** How many addresses a save would add and remove, compared case-insensitively. */
export function approverChanges(
  current: readonly string[],
  next: readonly string[],
): { added: number; removed: number } {
  const before = new Set(current.map((address) => address.toLowerCase()));
  const after = new Set(next.map((address) => address.toLowerCase()));
  return {
    added: next.filter((address) => !before.has(address.toLowerCase())).length,
    removed: current.filter((address) => !after.has(address.toLowerCase())).length,
  };
}

/** The consequence in plain words: what a payment held for review will need before it can settle. */
export function approvalRule(threshold: number, approverCount: number): string {
  const noun = approverCount === 1 ? "approver" : "approvers";
  return `Each payment held for review needs ${threshold} of these ${approverCount} ${noun} to sign before it can settle.`;
}

export type ChainSyncTone = "neutral" | "success" | "warning" | "danger";

export type ChainSyncCopy = { tone: ChainSyncTone; title: string; body: string };

const CHAIN_SYNC_COPY: Record<string, ChainSyncCopy> = {
  PENDING: {
    tone: "neutral",
    title: "Queued for the on-chain Registry",
    body: "The Registry has not been updated yet, so on-chain approvals still use the previous set.",
  },
  PROCESSING: {
    tone: "neutral",
    title: "Updating the on-chain Registry",
    body: "The change is being written to the Registry now.",
  },
  SUCCEEDED: {
    tone: "success",
    title: "The on-chain Registry matches this set",
    body: "Approvals on chain now use the set you saved.",
  },
  FAILED: {
    tone: "danger",
    title: "The on-chain update failed",
    body: "It will be retried. Until it succeeds, the Registry keeps the previous set.",
  },
  SUPERSEDED: {
    tone: "neutral",
    title: "Replaced by a newer change",
    body: "A later save supersedes this update. The newest saved set is the one that reaches the chain.",
  },
  SKIPPED: {
    tone: "warning",
    title: "On-chain sync is off here",
    body: "This environment does not write to the Registry, so the saved set is not on chain.",
  },
};

const UNKNOWN_CHAIN_SYNC: ChainSyncCopy = {
  tone: "neutral",
  title: "On-chain status unknown",
  body: "Refresh the page to see the current Registry status.",
};

export function describeChainSync(status: string): ChainSyncCopy {
  return CHAIN_SYNC_COPY[status] ?? UNKNOWN_CHAIN_SYNC;
}
