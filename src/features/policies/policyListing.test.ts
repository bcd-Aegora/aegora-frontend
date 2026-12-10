import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_QUERY,
  hasPolicy,
  isNarrowed,
  listPolicies,
  needsAttention,
  activeFilterCount,
  pageForAgent,
  parseOpenAgent,
  parsePage,
  parseQuery,
  rowStatus,
  toSearchString,
  type ListingQuery,
  type RowLoad,
} from "./policyListing";
import type { AgentPolicy, PolicyRules, PolicyVersion } from "./types";

const rules = (over: Partial<PolicyRules> = {}): PolicyRules => ({
  dailyBudget: "10.00",
  perTxMax: "5.00",
  approvalThreshold: "1.00",
  asset: "USDC",
  network: "Base Sepolia",
  providerRule: "Any",
  categories: "Any",
  velocityLimitPerHour: null,
  expiresAt: "",
  ...over,
});

const version = (over: Partial<PolicyVersion> = {}): PolicyVersion => ({
  version: 1,
  status: "ACTIVE",
  publishedAt: "2026-11-01T00:00:00.000Z",
  publishedBy: "tester",
  hash: "0xaaaa1111",
  anchored: false,
  note: "",
  rules: rules(),
  ...over,
});

const policy = (
  name: string,
  over: Partial<AgentPolicy> = {},
  v: Partial<PolicyVersion> = {},
): AgentPolicy => ({
  agentId: `agt_${name}`,
  agentName: name,
  agentStatus: "ACTIVE",
  versions: [version(v)],
  ...over,
});

/** The placeholder the page builds for an agent with no policy. Carries default limits on purpose. */
const noPolicy = (name: string, over: Partial<AgentPolicy> = {}): AgentPolicy =>
  policy(name, over, {
    version: 0,
    publishedAt: new Date(0).toISOString(),
    hash: "none",
    rules: rules({ dailyBudget: "25.00" }),
  });

const FLEET: AgentPolicy[] = [
  policy("bravo", {}, { publishedAt: "2026-11-03T00:00:00.000Z", hash: "0xaaaa1111" }),
  policy("alpha", { agentStatus: "PAUSED" }, {
    publishedAt: "2026-11-05T00:00:00.000Z",
    hash: "0xbbbb2222",
    rules: rules({ dailyBudget: "50.00" }),
  }),
  noPolicy("charlie", { agentStatus: "REVOKED" }),
  noPolicy("delta"),
  policy("echo", {}, {
    publishedAt: "2026-11-04T00:00:00.000Z",
    hash: "0xcccc3333",
    rules: rules({ dailyBudget: "100.00" }),
  }),
];

const q = (over: Partial<ListingQuery>): ListingQuery => ({ ...DEFAULT_QUERY, ...over });
const names = (list: AgentPolicy[]) => list.map((p) => p.agentName);

describe("hasPolicy", () => {
  it("is false for the version-0 placeholder", () => {
    assert.equal(hasPolicy(noPolicy("x")), false);
    assert.equal(hasPolicy(policy("x")), true);
  });
});

describe("needsAttention", () => {
  it("flags an active agent with no policy and any paused agent", () => {
    assert.equal(needsAttention(noPolicy("d")), true);
    assert.equal(needsAttention(policy("a", { agentStatus: "PAUSED" })), true);
  });

  it("does not flag a healthy active agent or a revoked agent", () => {
    assert.equal(needsAttention(policy("ok")), false);
    assert.equal(needsAttention(noPolicy("r", { agentStatus: "REVOKED" })), false);
  });

  it("treats a loading row as unknown (not flagged) and a failed row as flagged", () => {
    const load: RowLoad = {
      agt_d: { kind: "loading" },
      agt_e: {
        kind: "failed",
        failure: { tone: "danger", text: "x", retryable: true } as never,
      },
    };
    assert.equal(needsAttention(noPolicy("d"), load), false);
    assert.equal(needsAttention(policy("e"), load), true);
  });
});

describe("listPolicies sorting", () => {
  it("defaults to needs attention first", () => {
    assert.deepEqual(names(listPolicies(FLEET, DEFAULT_QUERY)), ["alpha", "delta", "bravo", "charlie", "echo"]);
  });

  it("sorts by most recently published; policy-less rows go last, by name", () => {
    assert.deepEqual(names(listPolicies(FLEET, q({ sort: "recent" }))), ["alpha", "echo", "bravo", "charlie", "delta"]);
  });

  it("sorts by name A-Z and Z-A", () => {
    assert.deepEqual(names(listPolicies(FLEET, q({ sort: "name-asc" }))), ["alpha", "bravo", "charlie", "delta", "echo"]);
    assert.deepEqual(names(listPolicies(FLEET, q({ sort: "name-desc" }))), ["echo", "delta", "charlie", "bravo", "alpha"]);
  });

  it("sorts by daily budget high to low and ignores the placeholder's default limits", () => {
    assert.deepEqual(names(listPolicies(FLEET, q({ sort: "budget" }))), ["echo", "alpha", "bravo", "charlie", "delta"]);
  });

  it("puts rows that need attention first, then by name", () => {
    assert.deepEqual(names(listPolicies(FLEET, q({ sort: "attention" }))), ["alpha", "delta", "bravo", "charlie", "echo"]);
  });

  it("treats an unparseable publish date as oldest instead of breaking the order", () => {
    const broken = policy("zulu", {}, { publishedAt: "not-a-date" });
    assert.deepEqual(names(listPolicies([broken, ...FLEET], q({ sort: "recent" }))).slice(0, 3), ["alpha", "echo", "bravo"]);
  });
});

describe("listPolicies filtering", () => {
  it("filters by agent status", () => {
    assert.deepEqual(names(listPolicies(FLEET, q({ status: "PAUSED" }))), ["alpha"]);
    assert.deepEqual(names(listPolicies(FLEET, q({ status: "REVOKED" }))), ["charlie"]);
  });

  it("attention filter keeps only rows that need attention", () => {
    assert.deepEqual(names(listPolicies(FLEET, q({ attention: true }))), ["alpha", "delta"]);
  });

  it("attention filter excludes loading rows and includes failed rows", () => {
    const load: RowLoad = {
      agt_delta: { kind: "loading" },
      agt_echo: { kind: "failed", failure: { tone: "danger", text: "x", retryable: true } as never },
    };
    assert.deepEqual(names(listPolicies(FLEET, q({ attention: true }), load)), ["alpha", "echo"]);
  });

  it("combines status and search", () => {
    assert.deepEqual(names(listPolicies(FLEET, q({ status: "ACTIVE", search: "e" }))), ["delta", "echo"]);
  });
});

describe("listPolicies search", () => {
  it("matches name case-insensitively and ignores surrounding whitespace", () => {
    assert.deepEqual(names(listPolicies(FLEET, q({ search: "  BRAV " }))), ["bravo"]);
  });

  it("matches agent id", () => {
    assert.deepEqual(names(listPolicies(FLEET, q({ search: "agt_del" }))), ["delta"]);
  });

  it("matches the policy hash prefix with or without 0x", () => {
    assert.deepEqual(names(listPolicies(FLEET, q({ search: "0xbbbb" }))), ["alpha"]);
    assert.deepEqual(names(listPolicies(FLEET, q({ search: "bbbb2" }))), ["alpha"]);
  });

  it("does not match a bare 0x, the 'none' hash of a missing policy, or limit numbers", () => {
    assert.deepEqual(listPolicies(FLEET, q({ search: "0x" })), []);
    assert.deepEqual(listPolicies(FLEET, q({ search: "none" })), []);
    assert.deepEqual(listPolicies(FLEET, q({ search: "100.00" })), []);
  });

  it("returns nothing for a search that matches nothing", () => {
    assert.deepEqual(listPolicies(FLEET, q({ search: "zzz" })), []);
  });

  it("never mutates its input and returns a new array", () => {
    const copy = structuredClone(FLEET);
    const out = listPolicies(FLEET, q({ sort: "name-desc" }));
    assert.deepEqual(FLEET, copy);
    assert.notEqual(out, FLEET);
  });
});

describe("isNarrowed", () => {
  it("is false for defaults, a sort-only change and whitespace-only search", () => {
    assert.equal(isNarrowed(DEFAULT_QUERY), false);
    assert.equal(isNarrowed(q({ sort: "budget" })), false);
    assert.equal(isNarrowed(q({ search: "   " })), false);
  });

  it("is true for a status filter, the attention toggle or a real search", () => {
    assert.equal(isNarrowed(q({ status: "PAUSED" })), true);
    assert.equal(isNarrowed(q({ attention: true })), true);
    assert.equal(isNarrowed(q({ search: "a" })), true);
  });
});

describe("activeFilterCount", () => {
  it("ignores search and sort", () => {
    assert.equal(activeFilterCount(DEFAULT_QUERY), 0);
    assert.equal(activeFilterCount(q({ search: "bot", sort: "recent" })), 0);
  });

  it("counts status and attention only", () => {
    assert.equal(activeFilterCount(q({ status: "PAUSED" })), 1);
    assert.equal(activeFilterCount(q({ status: "ACTIVE", attention: true })), 2);
  });
});

describe("URL state", () => {
  const params = (record: Record<string, string>) => ({ get: (k: string) => record[k] ?? null });

  it("parses a full query", () => {
    assert.deepEqual(parseQuery(params({ q: "alpha", status: "PAUSED", attention: "1", sort: "budget" })), {
      search: "alpha",
      status: "PAUSED",
      attention: true,
      sort: "budget",
    });
  });

  it("falls back to defaults for missing or invalid values", () => {
    assert.deepEqual(parseQuery(params({})), DEFAULT_QUERY);
    assert.deepEqual(parseQuery(params({ status: "bogus", sort: "bogus", attention: "yes" })), DEFAULT_QUERY);
  });

  it("reads the open agent, treating empty as none", () => {
    assert.equal(parseOpenAgent(params({ agent: "agt_1" })), "agt_1");
    assert.equal(parseOpenAgent(params({ agent: "" })), null);
    assert.equal(parseOpenAgent(params({})), null);
  });

  it("serializes only non-default values", () => {
    assert.equal(toSearchString(DEFAULT_QUERY, null), "");
    assert.equal(toSearchString(DEFAULT_QUERY, null, 1), "");
    assert.equal(toSearchString(DEFAULT_QUERY, null, 3), "page=3");
    assert.equal(
      toSearchString({ search: "a b", status: "PAUSED", attention: true, sort: "budget" }, "agt_1", 2),
      "q=a+b&status=PAUSED&attention=1&sort=budget&page=2&agent=agt_1",
    );
  });

  it("reads whole page numbers from one upwards", () => {
    assert.equal(parsePage(params({})), 1);
    assert.equal(parsePage(params({ page: "0" })), 1);
    assert.equal(parsePage(params({ page: "two" })), 1);
    assert.equal(parsePage(params({ page: "12" })), 12);
  });

  it("round-trips through URLSearchParams", () => {
    const query: ListingQuery = { search: "x&y=z", status: "ACTIVE", attention: true, sort: "recent" };
    const url = new URLSearchParams(toSearchString(query, "agt_9", 4));
    assert.deepEqual(parseQuery(url), query);
    assert.equal(parseOpenAgent(url), "agt_9");
    assert.equal(parsePage(url), 4);
  });
});

describe("rowStatus", () => {
  const failed: RowLoad = {
    agt_x: { kind: "failed", failure: { tone: "danger", text: "x", retryable: true } as never },
  };

  it("gives one status per row: load state first, then the agent, then missing rules", () => {
    assert.deepEqual(rowStatus(policy("x"), { kind: "loading" }), { tone: "neutral", label: "Loading" });
    assert.deepEqual(rowStatus(policy("x"), failed.agt_x), { tone: "danger", label: "Couldn't load" });
    assert.deepEqual(rowStatus(noPolicy("x", { agentStatus: "REVOKED" }), undefined), { tone: "danger", label: "Revoked" });
    assert.deepEqual(rowStatus(noPolicy("x", { agentStatus: "PAUSED" }), undefined), { tone: "warning", label: "Paused" });
    assert.deepEqual(rowStatus(noPolicy("x"), undefined), { tone: "warning", label: "No rules" });
    assert.deepEqual(rowStatus(policy("x"), undefined), { tone: "success", label: "Active" });
  });
});

describe("pageForAgent", () => {
  const matches = [policy("a"), policy("b"), policy("c"), policy("d"), policy("e")];

  it("returns page 1 when the agent is missing or unset", () => {
    assert.equal(pageForAgent(matches, null, 2), 1);
    assert.equal(pageForAgent(matches, "agt_zzz", 2), 1);
  });

  it("maps the agent to the 1-based page that holds it", () => {
    assert.equal(pageForAgent(matches, "agt_a", 2), 1);
    assert.equal(pageForAgent(matches, "agt_b", 2), 1);
    assert.equal(pageForAgent(matches, "agt_c", 2), 2);
    assert.equal(pageForAgent(matches, "agt_e", 2), 3);
  });
});
