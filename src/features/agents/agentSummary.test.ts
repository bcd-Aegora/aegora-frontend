import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { summaryFor } from "./agentSummary";

const agent = (id: string, status: "ACTIVE" | "PAUSED" | "REVOKED" = "ACTIVE") => ({ id, status });
const base = {
  agents: [agent("a"), agent("b"), agent("c", "PAUSED")],
  rules: {},
  frozen: new Set<string>(),
  freezeUnknown: false,
  stopped: false,
};

describe("summaryFor", () => {
  it("is hidden when nothing needs attention, including while rules load", () => {
    assert.equal(summaryFor(base), null);
    assert.equal(summaryFor({ ...base, rules: { a: { kind: "loading" } } }), null);
  });

  it("counts active, unfrozen agents and says what needs doing", () => {
    const summary = summaryFor({ ...base, frozen: new Set(["b"]), rules: { a: { kind: "none" } } });
    assert.equal(summary?.headline, "1 of 3 agents can ask to pay.");
    assert.equal(summary?.detail, "1 frozen. 1 needs spending rules.");
    assert.equal(summary?.missing, 1);
    assert.equal(summary?.attentionHint, true);
  });

  it("includes waiting payments when known", () => {
    const summary = summaryFor({
      ...base,
      agents: [agent("a"), agent("b")],
      waiting: { kind: "ready", byAgent: new Map([["a", 2]]), amountByAgent: new Map() },
    });
    assert.equal(summary?.detail, "2 payments waiting.");
  });

  it("never counts agents during a workspace stop", () => {
    assert.equal(summaryFor({ ...base, stopped: true })?.headline, "All payments are stopped.");
  });

  it("gives no count when freeze state is unknown", () => {
    assert.equal(
      summaryFor({ ...base, freezeUnknown: true })?.headline,
      "It isn't known which agents can ask to pay.",
    );
  });

  it("says so when no agent can ask to pay, even with nothing else to fix", () => {
    const summary = summaryFor({ ...base, agents: [agent("a", "PAUSED"), agent("b", "REVOKED")] });
    assert.equal(summary?.headline, "No agent can ask to pay.");
  });

  it("ignores a revoked agent's failed or missing rules", () => {
    const agents = [agent("a", "REVOKED")];
    assert.equal(summaryFor({ ...base, agents, rules: { a: { kind: "none" } } }), null);
  });
});
