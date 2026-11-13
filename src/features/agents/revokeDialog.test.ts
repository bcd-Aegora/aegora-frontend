import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { revokeConsequences } from "./revokeDialog";

const agent = { walletLabel: "Test wallet · bounded", network: "Base Sepolia" };

describe("revokeConsequences", () => {
  it("states the three consequences the list already shows", () => {
    assert.deepEqual(revokeConsequences(agent), [
      "It will never be able to propose payments again, including from test wallet · bounded on Base Sepolia.",
      "To use it again you would register a new agent.",
      "If you only need a break, pause it instead. Pausing is reversible.",
    ]);
  });

  it("adds the policy consequence second when a policy version is given", () => {
    const lines = revokeConsequences(agent, { policyVersion: 3 });
    assert.equal(lines.length, 4);
    assert.equal(lines[1], "Its policy v3 will be retired and cannot be changed.");
  });
});
