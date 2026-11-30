import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { emblemVariant, limitMessage, lookFor, shortIds } from "./agentLook";

const NONE = { kind: "none" } as const;

describe("lookFor", () => {
  it("lets the most serious state win", () => {
    assert.equal(lookFor({ status: "REVOKED", frozen: true, rules: NONE }), "revoked");
    assert.equal(lookFor({ status: "PAUSED", frozen: true, rules: NONE }), "frozen");
    assert.equal(lookFor({ status: "PAUSED", frozen: false, rules: NONE }), "paused");
    assert.equal(lookFor({ status: "ACTIVE", frozen: false, rules: NONE }), "needs-rules");
  });

  it("never reads unknown rules as missing", () => {
    assert.equal(lookFor({ status: "ACTIVE", frozen: false, rules: undefined }), "ready");
    assert.equal(lookFor({ status: "ACTIVE", frozen: false, rules: { kind: "loading" } }), "ready");
  });
});

describe("emblemVariant", () => {
  it("outlines an agent without rules, fades a frozen one and greys a stopped one", () => {
    assert.equal(emblemVariant("needs-rules"), "outline");
    assert.equal(emblemVariant("paused"), "greyed");
    assert.equal(emblemVariant("frozen"), "faded");
    assert.equal(emblemVariant("revoked"), "greyed");
    assert.equal(emblemVariant("ready"), "full");
  });
});

describe("shortIds", () => {
  it("marks only agents whose name repeats, ignoring case and outer spaces", () => {
    const ids = shortIds([
      { id: "cmw_aaaaaa111111", name: "Research assistant" },
      { id: "cmw_bbbbbb222222", name: " research Assistant " },
      { id: "cmw_cccccc333333", name: "OpsCourier" },
    ]);
    assert.equal(ids.get("cmw_aaaaaa111111"), "ID …111111");
    assert.equal(ids.get("cmw_bbbbbb222222"), "ID …222222");
    assert.equal(ids.has("cmw_cccccc333333"), false);
  });
});

describe("limitMessage", () => {
  it("is silent below 80 percent", () => {
    assert.equal(limitMessage(7.99, 10), null);
    assert.equal(limitMessage(0, 0), null);
  });

  it("states the percentage settled from 80 percent, rounded down", () => {
    assert.equal(limitMessage(8, 10), "80% of today's budget settled");
    assert.equal(limitMessage(0.08, 0.1), "80% of today's budget settled");
    assert.equal(limitMessage(9.99, 10), "99% of today's budget settled");
  });

  it("says fully settled at 100 percent or more", () => {
    assert.equal(limitMessage(10, 10), "Today's budget is fully settled");
    assert.equal(limitMessage(12, 10), "Today's budget is fully settled");
  });
});
