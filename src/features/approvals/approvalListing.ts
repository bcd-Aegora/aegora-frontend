import { toNumber } from "@/lib/format";
import type { ApprovalRequest } from "./types";

export type RiskFilter = "ALL" | "FLAGGED" | "CLEAR";
export type SortKey = "DEFAULT" | "EXPIRY" | "NEWEST" | "AMOUNT_DESC" | "AMOUNT_ASC";

export type ListingQuery = { search: string; risk: RiskFilter; sort: SortKey };

export const DEFAULT_QUERY: ListingQuery = { search: "", risk: "ALL", sort: "DEFAULT" };

export const SORT_OPTIONS: readonly { value: SortKey; label: string }[] = [
  { value: "DEFAULT", label: "Queue order" },
  { value: "EXPIRY", label: "Expiring soonest" },
  { value: "NEWEST", label: "Newest first" },
  { value: "AMOUNT_DESC", label: "Amount: high to low" },
  { value: "AMOUNT_ASC", label: "Amount: low to high" },
];

export function isNarrowed(query: ListingQuery): boolean {
  return query.search.trim() !== "" || query.risk !== "ALL";
}

function matches(entry: ApprovalRequest, needle: string): boolean {
  if (needle === "") return true;
  return [entry.agentName, entry.providerName, entry.serviceName, entry.id, entry.recipient, entry.network]
    .join("\n")
    .toLowerCase()
    .includes(needle);
}

/** One agent's rows, for the link from the agent list. No id means no filtering. */
export function forAgent(entries: readonly ApprovalRequest[], agentId?: string): ApprovalRequest[] {
  return agentId ? entries.filter((entry) => entry.agentId === agentId) : [...entries];
}

/**
 * Search, filter, then sort. Display only: ordering never decides a payment, and amounts stay
 * strings in the data. The sort is stable, so ties keep the order the API returned.
 */
export function listApprovals(entries: readonly ApprovalRequest[], query: ListingQuery): ApprovalRequest[] {
  const needle = query.search.trim().toLowerCase();
  const kept = entries.filter(
    (entry) =>
      matches(entry, needle) &&
      (query.risk === "ALL" || (query.risk === "FLAGGED") === entry.riskFlags.length > 0),
  );
  const compare: Record<SortKey, (a: ApprovalRequest, b: ApprovalRequest) => number> = {
    DEFAULT: () => 0,
    EXPIRY: (a, b) => Date.parse(a.expiresAt) - Date.parse(b.expiresAt),
    NEWEST: (a, b) => Date.parse(b.requestedAt) - Date.parse(a.requestedAt),
    AMOUNT_DESC: (a, b) => toNumber(b.amount) - toNumber(a.amount),
    AMOUNT_ASC: (a, b) => toNumber(a.amount) - toNumber(b.amount),
  };
  return kept.map((entry, index) => ({ entry, index }))
    .sort((a, b) => compare[query.sort](a.entry, b.entry) || a.index - b.index)
    .map(({ entry }) => entry);
}
