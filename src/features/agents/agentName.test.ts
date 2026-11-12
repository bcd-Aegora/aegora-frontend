import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MAX_NAME_LENGTH, MIN_NAME_LENGTH, availableSuggestions, validateAgentName } from "./agentName";

describe("validateAgentName", () => {
  it("treats an empty or whitespace-only name as empty, not as an error to show", () => {
    assert.equal(validateAgentName("", []).kind, "empty");
    assert.equal(validateAgentName("   ", []).kind, "empty");
    assert.equal(validateAgentName("", []).valid, false);
  });

  it("flags a name shorter than the minimum", () => {
    const result = validateAgentName("a", []);
    assert.equal(result.kind, "short");
    assert.equal(result.valid, false);
    assert.match(result.message ?? "", new RegExp(String(MIN_NAME_LENGTH)));
  });

  it("accepts a name at the minimum and the maximum length", () => {
    assert.equal(validateAgentName("ab", []).valid, true);
    assert.equal(validateAgentName("x".repeat(MAX_NAME_LENGTH), []).valid, true);
  });

  it("measures length after trimming", () => {
    assert.equal(validateAgentName("  a  ", []).kind, "short");
    assert.equal(validateAgentName("  ab  ", []).valid, true);
  });

  it("flags a name longer than the maximum", () => {
    const result = validateAgentName("x".repeat(MAX_NAME_LENGTH + 1), []);
    assert.equal(result.kind, "long");
    assert.equal(result.valid, false);
  });

  it("flags a duplicate ignoring case and surrounding spaces, and names the clash", () => {
    const result = validateAgentName("  researchbot ", ["ResearchBot", "OpsCourier"]);
    assert.equal(result.kind, "duplicate");
    assert.equal(result.valid, false);
    assert.match(result.message ?? "", /researchbot/i);
  });

  it("accepts a unique name and has no message", () => {
    const result = validateAgentName("SupportBot", ["ResearchBot"]);
    assert.deepEqual(result, { valid: true, kind: null, message: null });
  });
});

describe("availableSuggestions", () => {
  it("returns three suggestions by default", () => {
    assert.equal(availableSuggestions([]).length, 3);
  });

  it("skips names that are already taken, ignoring case", () => {
    const [first] = availableSuggestions([]);
    const next = availableSuggestions([first.toUpperCase()]);
    assert.ok(!next.map((n) => n.toLowerCase()).includes(first.toLowerCase()));
    assert.equal(next.length, 3);
  });

  it("returns fewer than requested when the pool runs out", () => {
    const all = availableSuggestions([], 100);
    assert.deepEqual(availableSuggestions(all, 3), []);
  });

  it("returns an empty list when asked for none", () => {
    assert.deepEqual(availableSuggestions([], 0), []);
  });
});
