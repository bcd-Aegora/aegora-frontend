import type { ApiFailure } from "@/lib/api/describeApiError";
import { toNumber } from "@/lib/format";
import type { AgentPolicy } from "./types";

/** Rows per page. Matches the Agents list density so console lists feel the same. */
export const PAGE_SIZE = 12;

export type StatusFilter = "ALL" | AgentPolicy["agentStatus"];
export type SortKey = "recent" | "name-asc" | "name-desc" | "budget" | "attention";

export const SORT_OPTIONS: readonly { value: SortKey; label: string }[] = [
  { value: "attention", label: "Needs attention first" },
  { value: "recent", label: "Recently published" },
  { value: "name-asc", label: "Name A–Z" },
  { value: "name-desc", label: "Name Z–A" },
  { value: "budget", label: "Daily budget (high to low)" },
];

export type ListingQuery = {
  search: string;
  status: StatusFilter;
  attention: boolean;
  sort: SortKey;
};

export const DEFAULT_QUERY: ListingQuery = { search: "", status: "ALL", attention: false, sort: "attention" };

/** Per-agent load state while policies stream in. An agent with no entry has finished loading. */
export type RowState = { kind: "loading" } | { kind: "failed"; failure: ApiFailure };
export type RowLoad = Readonly<Record<string, RowState>>;

const STATUSES: readonly StatusFilter[] = ["ALL", "ACTIVE", "PAUSED", "REVOKED"];
const SORTS: readonly SortKey[] = SORT_OPTIONS.map((option) => option.value);

/** Version 0 is the placeholder for an agent that has no real policy yet. */
export const hasPolicy = (policy: AgentPolicy): boolean => policy.versions[0].version > 0;

/**
 * Active agent with no policy, any paused agent, or a policy that failed to load. Revoked agents cannot
 * be changed, and a row still loading is unknown, so neither is flagged.
 */
export function needsAttention(policy: AgentPolicy, load: RowLoad = {}): boolean {
  const state = load[policy.agentId]?.kind;
  if (state === "loading") return false;
  if (state === "failed") return true;
  if (policy.agentStatus === "REVOKED") return false;
  return policy.agentStatus === "PAUSED" || !hasPolicy(policy);
}

/** The one badge a row shows. Load state comes first, because then nothing else is known. */
export function rowStatus(
  policy: AgentPolicy,
  state: RowState | undefined,
): { tone: "success" | "warning" | "danger" | "neutral"; label: string } {
  if (state?.kind === "loading") return { tone: "neutral", label: "Loading" };
  if (state?.kind === "failed") return { tone: "danger", label: "Couldn't load" };
  if (policy.agentStatus === "REVOKED") return { tone: "danger", label: "Revoked" };
  if (policy.agentStatus === "PAUSED") return { tone: "warning", label: "Paused" };
  if (!hasPolicy(policy)) return { tone: "warning", label: "No rules" };
  return { tone: "success", label: "Active" };
}

const byName = (a: AgentPolicy, b: AgentPolicy) =>
  a.agentName.localeCompare(b.agentName, "en", { sensitivity: "base" }) || a.agentId.localeCompare(b.agentId);

/** Descending compare that treats equal values (including two -Infinity) as a tie instead of NaN. */
const desc = (a: number, b: number) => (a === b ? 0 : b > a ? 1 : -1);

/** Policy-less rows and unparseable dates rank oldest. */
const publishedMs = (policy: AgentPolicy): number => {
  if (!hasPolicy(policy)) return Number.NEGATIVE_INFINITY;
  const ms = Date.parse(policy.versions[0].publishedAt);
  return Number.isNaN(ms) ? Number.NEGATIVE_INFINITY : ms;
};

/** The placeholder carries default limits, so a missing policy must rank below any real budget. */
const budget = (policy: AgentPolicy): number =>
  hasPolicy(policy) ? toNumber(policy.versions[0].rules.dailyBudget) : -1;

function matchesSearch(policy: AgentPolicy, search: string): boolean {
  const needle = search.trim().toLowerCase();
  if (needle === "") return true;
  if (policy.agentName.toLowerCase().includes(needle) || policy.agentId.toLowerCase().includes(needle)) {
    return true;
  }
  if (!hasPolicy(policy)) return false;
  const bare = needle.replace(/^0x/, "");
  if (bare === "") return false;
  const hash = policy.versions[0].hash.toLowerCase();
  return hash.startsWith(needle) || hash.replace(/^0x/, "").startsWith(bare);
}

/** Filter, search and sort. Returns a new array; the input is never mutated. */
export function listPolicies(
  policies: readonly AgentPolicy[],
  query: ListingQuery,
  load: RowLoad = {},
): AgentPolicy[] {
  const compare: Record<SortKey, (a: AgentPolicy, b: AgentPolicy) => number> = {
    recent: (a, b) => desc(publishedMs(a), publishedMs(b)) || byName(a, b),
    "name-asc": byName,
    "name-desc": (a, b) => byName(b, a),
    budget: (a, b) => desc(budget(a), budget(b)) || byName(a, b),
    attention: (a, b) =>
      Number(needsAttention(b, load)) - Number(needsAttention(a, load)) || byName(a, b),
  };
  return policies
    .filter(
      (policy) =>
        (query.status === "ALL" || policy.agentStatus === query.status) &&
        (!query.attention || needsAttention(policy, load)) &&
        matchesSearch(policy, query.search),
    )
    .sort(compare[query.sort]);
}

/**
 * 1-based page that contains `agentId` in an already filtered/sorted list. Falls back to page 1 when
 * the agent is missing so a kept row that left the match set does not force a bogus page.
 */
export function pageForAgent(
  matches: readonly AgentPolicy[],
  agentId: string | null,
  size: number = PAGE_SIZE,
): number {
  if (!agentId || size < 1) return 1;
  const index = matches.findIndex((policy) => policy.agentId === agentId);
  if (index < 0) return 1;
  return Math.floor(index / size) + 1;
}

/** How many filters are on, apart from search, which has its own visible box. */
export function activeFilterCount(query: ListingQuery): number {
  return [query.status !== "ALL", query.attention].filter(Boolean).length;
}

/** True when search or a filter hides rows. Sort only reorders, so it does not count. */
export function isNarrowed(query: ListingQuery): boolean {
  return query.status !== "ALL" || query.attention || query.search.trim() !== "";
}

type ParamReader = { get(name: string): string | null };

/** Reads a query from the URL; anything missing or unrecognised falls back to the default. */
export function parseQuery(params: ParamReader): ListingQuery {
  const status = params.get("status");
  const sort = params.get("sort");
  return {
    search: params.get("q") ?? DEFAULT_QUERY.search,
    status: STATUSES.includes(status as StatusFilter) ? (status as StatusFilter) : DEFAULT_QUERY.status,
    attention: params.get("attention") === "1",
    sort: SORTS.includes(sort as SortKey) ? (sort as SortKey) : DEFAULT_QUERY.sort,
  };
}

export function parseOpenAgent(params: ParamReader): string | null {
  const id = params.get("agent");
  return id ? id : null;
}

/** Whole pages from 1 upwards; anything else is page 1. */
export function parsePage(params: ParamReader): number {
  const raw = params.get("page") ?? "";
  return /^[1-9]\d*$/.test(raw) ? Number(raw) : 1;
}

/** Query string (no leading "?") holding only the non-default values. Empty string when all default. */
export function toSearchString(query: ListingQuery, openAgentId: string | null, page = 1): string {
  const out = new URLSearchParams();
  if (query.search !== DEFAULT_QUERY.search) out.set("q", query.search);
  if (query.status !== DEFAULT_QUERY.status) out.set("status", query.status);
  if (query.attention) out.set("attention", "1");
  if (query.sort !== DEFAULT_QUERY.sort) out.set("sort", query.sort);
  if (page > 1) out.set("page", String(page));
  if (openAgentId) out.set("agent", openAgentId);
  return out.toString();
}
