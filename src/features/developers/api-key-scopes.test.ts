import assert from "node:assert/strict";
import test from "node:test";
import { API_KEY_SCOPES, DEFAULT_API_KEY_SCOPES } from "./api-key-scopes";

test("every scope offered in the form is unique and labelled", () => {
  const values = API_KEY_SCOPES.map((scope) => scope.value);
  assert.equal(new Set(values).size, values.length);
  for (const scope of API_KEY_SCOPES) {
    assert.ok(scope.label.length > 0);
    assert.ok(scope.hint.length > 0);
  }
});

test("the default selection is a non-empty subset of the offered scopes", () => {
  const offered = new Set<string>(API_KEY_SCOPES.map((scope) => scope.value));
  assert.ok(DEFAULT_API_KEY_SCOPES.length > 0);
  for (const scope of DEFAULT_API_KEY_SCOPES) {
    assert.ok(offered.has(scope), `${scope} is not offered`);
  }
});

test("a key with the default scopes can run a preflight", () => {
  assert.ok(DEFAULT_API_KEY_SCOPES.includes("preflight:run"));
  assert.ok(DEFAULT_API_KEY_SCOPES.includes("agents:read"));
});

test("no offered scope lets a key decide approvals or manage members", () => {
  for (const scope of API_KEY_SCOPES) {
    assert.doesNotMatch(scope.value, /^(approvals:decide|members:)/);
  }
});
