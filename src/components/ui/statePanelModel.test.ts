import assert from "node:assert/strict";
import test from "node:test";
import { toStateTone } from "./statePanelModel";

test("maps unknown settlement state to warning tone", () => {
  assert.equal(toStateTone("unknown_settlement"), "warning");
});

test("maps journey state kinds to notice tones", () => {
  assert.equal(toStateTone("success"), "success");
  assert.equal(toStateTone("validation"), "danger");
  assert.equal(toStateTone("permission"), "danger");
  assert.equal(toStateTone("warning"), "warning");
  assert.equal(toStateTone("dependency"), "danger");
  assert.equal(toStateTone("empty"), "neutral");
  assert.equal(toStateTone("loading"), "info");
});