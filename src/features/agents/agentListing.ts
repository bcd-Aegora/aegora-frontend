import { attentionReasonFor } from "./agentAttention";
import { needsRules, type RulesById } from "./agentRules";
import type { PendingState } from "./pendingApprovals";
import type { SpendState } from "./spendToday";
import type { Agent, AgentStatus } from "./types";

/** Optional signals that refine "needs attention first" to match the spotlight. */
export type AttentionContext = {
  waiting?: PendingState;
  spend?: SpendState;
};

/** Agents on one page: fills whole rows of two, three or four cards. */
export const PAGE_SIZE = 12;

export type SortKey = "attention" | "recent" | "name-asc" | "name-desc" | "status";

export const SORT_OPTIONS: readonly { value: SortKey; label: string }[] = [
  { value: "attention", label: "Needs attention first" },
  { value: "recent", label: "Recently changed" },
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
  sort: "attention",
};

const STATUS_RANK: Record<AgentStatus, number> = { ACTIVE: 0, PAUSED: 1, REVOKED: 2 };

const byName = (a: Agent, b: Agent) =>
  a.name.localeCompare(b.name, "en", { sensitivity: "base" }) || a.id.localeCompare(b.id);

/** Unparseable dates sort as oldest instead of poisoning the comparison with NaN. */
const time = (agent: Agent) => {
  const ms = Date.parse(agent.updatedAt);
  return Number.isNaN(ms) ? Number.NEGATIVE_INFINITY : ms;
};

const COMPARE: Record<Exclude<SortKey, "attention">, (a: Agent, b: Agent) => number> = {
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

/**
 * Lower comes first — same order as the attention spotlight:
 * frozen, needs rules, waiting, near-limit, paused, ready, revoked.
 */
export function attentionRank(
  agent: Agent,
  rules: RulesById,
  frozen: ReadonlySet<string>,
  context: AttentionContext = {},
): number {
  if (agent.status === "REVOKED") return 6;
  const reason = attentionReasonFor(agent, {
    frozen,
    rules,
    waiting: context.waiting,
    spend: context.spend,
  });
  if (reason === "frozen") return 0;
  if (reason === "needs-rules") return 1;
  if (reason === "waiting") return 2;
  if (reason === "near-limit") return 3;
  if (reason === "paused") return 4;
  return 5;
}

/** Filter, search and sort. Returns a new array; the input is never mutated. */
export function listAgents(
  agents: readonly Agent[],
  query: ListingQuery,
  rules: RulesById = {},
  frozen: ReadonlySet<string> = new Set(),
  context: AttentionContext = {},
): Agent[] {
  const compare =
    query.sort === "attention"
      ? (a: Agent, b: Agent) =>
          attentionRank(a, rules, frozen, context) - attentionRank(b, rules, frozen, context) ||
          COMPARE.recent(a, b)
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

/**
 * Shows matches in a remembered order, so pausing a card does not make it jump. The pinned agent
 * (just created) leads, followed by any agent the remembered order has not seen.
 */
export function holdOrder(
  matches: readonly Agent[],
  order: readonly string[],
  pinnedId: string | null = null,
): Agent[] {
  const position = new Map(order.map((id, index) => [id, index]));
  const at = (agent: Agent) => (agent.id === pinnedId ? -2 : (position.get(agent.id) ?? -1));
  return [...matches].sort((a, b) => at(a) - at(b));
}

/** Distinct networks, A–Z, for the network filter. */
export function networksOf(agents: readonly Agent[]): string[] {
  return [...new Set(agents.map((agent) => agent.network))].sort((a, b) => a.localeCompare(b, "en"));
}

/** True for a network, typed or shared in the address, that no agent uses. It would hide every agent. */
export function staleNetwork(network: string, networks: readonly string[]): boolean {
  return network !== "ALL" && !networks.includes(network);
}

/** How many filters are on, apart from search, which has its own visible box. */
export function activeFilters(query: ListingQuery): number {
  return [query.status !== "ALL", query.network !== "ALL", query.needsRules].filter(Boolean).length;
}

/** True when search or a filter hides agents. Sort only reorders, so it does not count. */
export function isNarrowed(query: ListingQuery): boolean {
  return query.status !== "ALL" || query.network !== "ALL" || query.needsRules || query.search.trim() !== "";
}
