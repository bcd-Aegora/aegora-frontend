import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { detailsPatch, validateDetails, type DetailsDraft } from "./agentDetails";
import type { Agent } from "./types";

const ADDRESS = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";
const PRIVATE_KEY_SHAPE = `0x${"a1".repeat(32)}`;

const AGENT: Agent = {
  id: "agt_1",
  name: "ResearchBot",
  status: "ACTIVE",
  walletLabel: "Test wallet · bounded",
  walletAddress: null,
  walletProvider: "aegora-test-wallet",
  walletCustody: "TEST_BOUNDED",
  network: "Base Sepolia",
  updatedAt: "2026-11-01T00:00:00.000Z",
};

const draft = (over: Partial<DetailsDraft> = {}): DetailsDraft => ({
  name: AGENT.name,
  walletLabel: AGENT.walletLabel,
  walletAddress: "",
  ...over,
});

const OTHERS = ["OpsCourier"];

describe("validateDetails", () => {
  it("accepts the unchanged draft, including the agent's own name", () => {
    assert.deepEqual(validateDetails(draft(), OTHERS), {});
  });

  it("rejects a name another agent already uses", () => {
    assert.match(validateDetails(draft({ name: "opscourier" }), OTHERS).name ?? "", /already exists/);
  });

  it("does not re-judge a name that was not changed, even if another agent shares it or it is long", () => {
    assert.equal(validateDetails(draft(), ["ResearchBot"], AGENT.name).name, undefined);
    const long = "x".repeat(60);
    assert.equal(validateDetails(draft({ name: long }), [], long).name, undefined);
  });

  it("still checks a name that was changed", () => {
    assert.ok(validateDetails(draft({ name: "OpsCourier" }), OTHERS, AGENT.name).name);
  });

  it("requires a name", () => {
    assert.ok(validateDetails(draft({ name: "  " }), OTHERS).name);
  });

  it("accepts an empty or well-formed public address", () => {
    assert.equal(validateDetails(draft({ walletAddress: ADDRESS }), OTHERS).walletAddress, undefined);
    assert.equal(validateDetails(draft({ walletAddress: "   " }), OTHERS).walletAddress, undefined);
  });

  it("rejects a malformed address", () => {
    assert.match(validateDetails(draft({ walletAddress: "0x1234" }), OTHERS).walletAddress ?? "", /42 characters/);
  });

  it("warns when a private key is pasted into either wallet field, with or without 0x", () => {
    for (const value of [PRIVATE_KEY_SHAPE, PRIVATE_KEY_SHAPE.slice(2)]) {
      assert.match(validateDetails(draft({ walletAddress: value }), OTHERS).walletAddress ?? "", /private key/i);
      assert.match(validateDetails(draft({ walletLabel: value }), OTHERS).walletLabel ?? "", /private key/i);
    }
  });

  it("requires a wallet label of at most 120 characters", () => {
    assert.ok(validateDetails(draft({ walletLabel: "" }), OTHERS).walletLabel);
    assert.ok(validateDetails(draft({ walletLabel: "x".repeat(121) }), OTHERS).walletLabel);
  });
});

describe("detailsPatch", () => {
  it("is empty when nothing changed, ignoring surrounding spaces", () => {
    assert.deepEqual(detailsPatch(AGENT, draft({ name: " ResearchBot " })), {});
  });

  it("sends only the changed fields", () => {
    assert.deepEqual(detailsPatch(AGENT, draft({ name: "Scout" })), { name: "Scout" });
    assert.deepEqual(detailsPatch(AGENT, draft({ walletAddress: ADDRESS })), { walletAddress: ADDRESS });
  });

  it("clears an address with null", () => {
    assert.deepEqual(detailsPatch({ ...AGENT, walletAddress: ADDRESS }, draft()), { walletAddress: null });
  });
});
