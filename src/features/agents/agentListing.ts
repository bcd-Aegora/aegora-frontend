import { needsRules, type RulesById } from "./agentRules";
import type { Agent, AgentStatus } from "./types";

/** Rows shown before "Show more". Keeps a large fleet from rendering hundreds of rows at once. */
export const PAGE_SIZE = 24;

export type SortKey = "recent" | "setup" | "name-asc" | "name-desc" | "status";

export const SORT_OPTIONS: readonly { value: SortKey; label: string }[] = [
  { value: "recent", label: "Recently changed" },
  { value: "setup", label: "Needs rules first" },
  { value: "name-asc", label: "Name A–Z" },
  { value: "name-desc", label: "Name Z–A" },
  { value: "status", label: "Status" },
];

export type ListingQuery = {
  status: AgentStatus | "ALL";
  /** A network name, or "ALL". */
  network: string;
  search: string;
  /** Only agents known to have no spending rules. */
  needsRules: boolean;
  sort: SortKey;
};

export const DEFAULT_QUERY: ListingQuery = {
  status: "ALL",
  network: "ALL",
  search: "",
  needsRules: false,
  sort: "recent",
};

const STATUS_RANK: Record<AgentStatus, number> = { ACTIVE: 0, PAUSED: 1, REVOKED: 2 };

const byName = (a: Agent, b: Agent) =>
  a.name.localeCompare(b.name, "en", { sensitivity: "base" }) || a.id.localeCompare(b.id);

/** Unparseable dates sort as oldest instead of poisoning the comparison with NaN. */
const time = (agent: Agent) => {
  const ms = Date.parse(agent.updatedAt);
  return Number.isNaN(ms) ? Number.NEGATIVE_INFINITY : ms;
};

const COMPARE: Record<Exclude<SortKey, "setup">, (a: Agent, b: Agent) => number> = {
  recent: (a, b) => {
    const diff = time(b) - time(a);
    // -Infinity minus -Infinity is NaN, so treat "both invalid" as a tie.
    return Number.isNaN(diff) || diff === 0 ? byName(a, b) : diff > 0 ? 1 : -1;
  },
  "name-asc": byName,
  "name-desc": (a, b) => byName(b, a),
  status: (a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status] || byName(a, b),
};

function matchesSearch(agent: Agent, search: string): boolean {
  const needle = search.trim().toLowerCase();
  if (needle === "") return true;
  return agent.name.toLowerCase().includes(needle) || agent.id.toLowerCase().includes(needle);
}

/** Filter, search and sort. Returns a new array; the input is never mutated. */
export function listAgents(agents: readonly Agent[], query: ListingQuery, rules: RulesById = {}): Agent[] {
  const compare =
    query.sort === "setup"
      ? (a: Agent, b: Agent) => Number(needsRules(b, rules)) - Number(needsRules(a, rules)) || byName(a, b)
      : COMPARE[query.sort];
  return agents
    .filter(
      (agent) =>
        (query.status === "ALL" || agent.status === query.status) &&
        (query.network === "ALL" || agent.network === query.network) &&
        (!query.needsRules || needsRules(agent, rules)) &&
        matchesSearch(agent, query.search),
    )
    .sort(compare);
}

/** Distinct networks, A–Z, for the network filter. */
export function networksOf(agents: readonly Agent[]): string[] {
  return [...new Set(agents.map((agent) => agent.network))].sort((a, b) => a.localeCompare(b, "en"));
}

/** True when search or a filter hides agents. Sort only reorders, so it does not count. */
export function isNarrowed(query: ListingQuery): boolean {
  return query.status !== "ALL" || query.network !== "ALL" || query.needsRules || query.search.trim() !== "";
}
