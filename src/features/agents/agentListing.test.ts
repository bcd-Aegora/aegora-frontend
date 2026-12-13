import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_QUERY,
  PAGE_SIZE,
  activeFilters,
  attentionRank,
  holdOrder,
  isNarrowed,
  listAgents,
  networksOf,
  staleNetwork,
  type ListingQuery,
} from "./agentListing";
import type { RulesById } from "./agentRules";
import type { Agent } from "./types";

const agent = (over: Partial<Agent> & Pick<Agent, "id" | "name">): Agent => ({
  status: "ACTIVE",
  walletLabel: "Test wallet",
  walletAddress: null,
  walletProvider: "aegora-test-wallet",
  walletCustody: "TEST_BOUNDED",
  network: "Base Sepolia",
  updatedAt: "2026-11-01T00:00:00.000Z",
  ...over,
});

const FLEET: Agent[] = [
  agent({ id: "agt_b", name: "bravo", updatedAt: "2026-11-03T00:00:00.000Z" }),
  agent({ id: "agt_a", name: "Alpha", status: "PAUSED", updatedAt: "2026-11-05T00:00:00.000Z" }),
  agent({ id: "agt_c", name: "Charlie", status: "REVOKED", network: "Ethereum Sepolia", updatedAt: "2026-11-02T00:00:00.000Z" }),
  agent({ id: "agt_d", name: "Delta", updatedAt: "2026-11-04T00:00:00.000Z" }),
];

const q = (over: Partial<ListingQuery>): ListingQuery => ({ ...DEFAULT_QUERY, ...over });
const names = (list: Agent[]) => list.map((a) => a.name);

describe("listAgents", () => {
  it("sorts by most recently changed when asked", () => {
    assert.deepEqual(names(listAgents(FLEET, q({ sort: "recent" }))), ["Alpha", "Delta", "bravo", "Charlie"]);
  });

  it("sorts by name A-Z ignoring case, and Z-A", () => {
    assert.deepEqual(names(listAgents(FLEET, q({ sort: "name-asc" }))), ["Alpha", "bravo", "Charlie", "Delta"]);
    assert.deepEqual(names(listAgents(FLEET, q({ sort: "name-desc" }))), ["Delta", "Charlie", "bravo", "Alpha"]);
  });

  it("sorts by status Active, Paused, Revoked, then by name", () => {
    assert.deepEqual(names(listAgents(FLEET, q({ sort: "status" }))), ["bravo", "Delta", "Alpha", "Charlie"]);
  });

  it("filters by status", () => {
    assert.deepEqual(names(listAgents(FLEET, q({ status: "PAUSED" }))), ["Alpha"]);
  });

  it("filters by network", () => {
    assert.deepEqual(names(listAgents(FLEET, q({ network: "Ethereum Sepolia" }))), ["Charlie"]);
  });

  it("searches name and ID, case-insensitively, ignoring surrounding spaces", () => {
    assert.deepEqual(names(listAgents(FLEET, q({ search: "  ALP " }))), ["Alpha"]);
    assert.deepEqual(names(listAgents(FLEET, q({ search: "agt_d" }))), ["Delta"]);
  });

  it("combines filters and search", () => {
    assert.deepEqual(names(listAgents(FLEET, q({ status: "ACTIVE", search: "a", sort: "name-asc" }))), ["bravo", "Delta"]);
  });

  it("returns nothing when nothing matches", () => {
    assert.deepEqual(listAgents(FLEET, q({ search: "zzz" })), []);
  });

  it("breaks name ties by ID so order is stable", () => {
    const twins = [agent({ id: "agt_2", name: "Twin" }), agent({ id: "agt_1", name: "Twin" })];
    assert.deepEqual(listAgents(twins, q({ sort: "name-asc" })).map((a) => a.id), ["agt_1", "agt_2"]);
  });

  it("does not mutate its input", () => {
    const copy = [...FLEET];
    listAgents(FLEET, q({ sort: "name-asc" }));
    assert.deepEqual(FLEET, copy);
  });

  it("tolerates an invalid updatedAt by sorting it last", () => {
    const list = [agent({ id: "agt_x", name: "Broken", updatedAt: "not a date" }), ...FLEET];
    assert.equal(listAgents(list, q({ sort: "recent" })).at(-1)?.name, "Broken");
  });
});

describe("networksOf", () => {
  it("returns distinct networks sorted A-Z", () => {
    assert.deepEqual(networksOf(FLEET), ["Base Sepolia", "Ethereum Sepolia"]);
  });
  it("returns an empty list for no agents", () => {
    assert.deepEqual(networksOf([]), []);
  });
});

describe("isNarrowed", () => {
  it("is false for the default query and when only sort changes", () => {
    assert.equal(isNarrowed(DEFAULT_QUERY), false);
    assert.equal(isNarrowed(q({ sort: "name-asc" })), false);
  });
  it("is true for search, status or network", () => {
    assert.equal(isNarrowed(q({ search: "a" })), true);
    assert.equal(isNarrowed(q({ search: "   " })), false);
    assert.equal(isNarrowed(q({ status: "PAUSED" })), true);
    assert.equal(isNarrowed(q({ network: "Base Sepolia" })), true);
  });
});

describe("needs spending rules", () => {
  // bravo and Alpha have no rules; Charlie is revoked; Delta is still loading.
  const rules: RulesById = {
    agt_b: { kind: "none" },
    agt_a: { kind: "none" },
    agt_c: { kind: "none" },
    agt_d: { kind: "loading" },
  };

  it("filters to agents that can still be given rules and have none", () => {
    assert.deepEqual(names(listAgents(FLEET, q({ needsRules: true, sort: "name-asc" }), rules)), ["Alpha", "bravo"]);
  });

  it("sorts by attention by default: needs rules, paused, ready, revoked", () => {
    assert.equal(DEFAULT_QUERY.sort, "attention");
    // bravo needs rules; Alpha is paused and also needs rules, so it ranks with them and is newer.
    assert.deepEqual(names(listAgents(FLEET, DEFAULT_QUERY, rules)), ["Alpha", "bravo", "Delta", "Charlie"]);
  });

  it("counts as narrowing the list", () => {
    assert.equal(isNarrowed(q({ needsRules: true })), true);
  });
});

describe("attention order", () => {
  const frozen = new Set(["agt_d"]);

  it("puts frozen first and revoked last", () => {
    assert.deepEqual(names(listAgents(FLEET, DEFAULT_QUERY, {}, frozen)), ["Delta", "Alpha", "bravo", "Charlie"]);
  });

  it("ranks frozen, needs rules, paused, ready, revoked", () => {
    const [bravo, alpha, charlie, delta] = FLEET;
    assert.equal(attentionRank(delta, {}, frozen), 0);
    assert.equal(attentionRank(bravo, { agt_b: { kind: "none" } }, frozen), 1);
    assert.equal(attentionRank(alpha, {}, frozen), 4);
    assert.equal(attentionRank(bravo, {}, frozen), 5);
    assert.equal(attentionRank(charlie, {}, new Set(["agt_c"])), 6);
  });

  it("ranks waiting and near-limit between needs-rules and paused", () => {
    const [bravo, alpha] = FLEET;
    assert.equal(
      attentionRank(bravo, {}, new Set(), {
        waiting: { kind: "ready", byAgent: new Map([["agt_b", 1]]), amountByAgent: new Map() },
      }),
      2,
    );
    assert.equal(attentionRank(alpha, {}, new Set()), 4);
  });
});

describe("holdOrder", () => {
  const ids = (list: Agent[]) => list.map((a) => a.id);
  const [bravo, alpha, charlie, delta] = FLEET;

  it("keeps the remembered order whatever order the matches arrive in", () => {
    assert.deepEqual(ids(holdOrder([bravo, alpha, delta], ["agt_d", "agt_b", "agt_a"])), ["agt_d", "agt_b", "agt_a"]);
  });

  it("puts the pinned agent first, then agents it has not seen", () => {
    assert.deepEqual(ids(holdOrder([alpha, charlie, delta], ["agt_a", "agt_d"], "agt_d")), ["agt_d", "agt_c", "agt_a"]);
  });
});

describe("activeFilters", () => {
  it("is zero for the default view, and search and sort do not count", () => {
    assert.equal(activeFilters(DEFAULT_QUERY), 0);
    assert.equal(activeFilters({ ...DEFAULT_QUERY, search: "bot", sort: "recent" }), 0);
  });

  it("counts status, network and needs rules separately", () => {
    assert.equal(activeFilters({ ...DEFAULT_QUERY, status: "PAUSED" }), 1);
    assert.equal(
      activeFilters({ ...DEFAULT_QUERY, status: "ACTIVE", network: "Base Sepolia", needsRules: true }),
      3,
    );
  });
});

describe("PAGE_SIZE", () => {
  it("fills whole rows of two, three or four cards", () => assert.equal(PAGE_SIZE, 12));
});

describe("staleNetwork", () => {
  it("is true only for a chosen network that no agent uses", () => {
    assert.equal(staleNetwork("foo", ["Base Sepolia"]), true);
    assert.equal(staleNetwork("Base Sepolia", ["Base Sepolia"]), false);
    assert.equal(staleNetwork("ALL", []), false);
  });
});
