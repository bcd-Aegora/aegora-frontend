import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { validateServiceEdit } from "./validateServiceDraft";

describe("validateServiceEdit", () => {
  it("accepts a valid name and an empty category", () => {
    assert.deepEqual(validateServiceEdit({ name: "Research feed", category: "" }), {});
  });

  it("rejects a name shorter than 2 and longer than 80 characters", () => {
    assert.ok(validateServiceEdit({ name: "a", category: "" }).name);
    assert.ok(validateServiceEdit({ name: "x".repeat(81), category: "" }).name);
  });

  it("rejects a category longer than 64 characters", () => {
    assert.ok(validateServiceEdit({ name: "Feed", category: "x".repeat(65) }).category);
  });

  it("trims before counting", () => {
    assert.deepEqual(validateServiceEdit({ name: "  ab  ", category: "  data " }), {});
  });
});
