import assert from "node:assert/strict";
import test from "node:test";
import { MAX_QUERY_LENGTH, singleParam } from "./searchParam";

test("singleParam", () => {
  assert.equal(singleParam("abc"), "abc");
  assert.equal(singleParam(undefined), undefined);
  assert.equal(singleParam(["a", "b"]), "a");
  assert.equal(singleParam([]), undefined);
  assert.equal(singleParam("x".repeat(300), MAX_QUERY_LENGTH)?.length, 200);
});
