import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { accessTokenNeedsRefresh } from "./refresh-session";

describe("accessTokenNeedsRefresh", () => {
  it("is false when exp is unknown", () => {
    assert.equal(accessTokenNeedsRefresh(undefined, 1_000), false);
  });

  it("is true when exp is within the skew window", () => {
    assert.equal(accessTokenNeedsRefresh(1_030, 1_000, 60), true);
  });

  it("is false when exp is still comfortably ahead", () => {
    assert.equal(accessTokenNeedsRefresh(1_200, 1_000, 60), false);
  });

  it("is true when already expired", () => {
    assert.equal(accessTokenNeedsRefresh(900, 1_000, 60), true);
  });
});
