import assert from "node:assert/strict";
import test from "node:test";
import {
  getConfirmIntro,
  getConsequenceCopy,
  getRegisterServiceConsequence,
} from "./consequenceCopy";

test("pause consequence mentions inactive settle", () => {
  assert.match(getConsequenceCopy({ demo: false, action: "PAUSE" }), /will not use/i);
  assert.match(getConsequenceCopy({ demo: true, action: "PAUSE" }), /browser/i);
});

test("resume consequence keeps Spending rules", () => {
  assert.match(getConsequenceCopy({ demo: false, action: "RESUME" }), /Spending rules/i);
  assert.match(getConsequenceCopy({ demo: true, action: "RESUME" }), /browser/i);
});

test("risky allow mentions verification/policy still refuse", () => {
  assert.match(getConsequenceCopy({ demo: false, action: "RISKY_ALLOW" }), /verified/i);
});

test("confirm intros are action-specific", () => {
  assert.match(getConfirmIntro({ demo: false, action: "PAUSE" }), /pause/i);
  assert.match(getConfirmIntro({ demo: false, action: "RESUME" }), /active|resume/i);
});

test("register service consequence says Active and Spending rules", () => {
  const live = getRegisterServiceConsequence(false);
  assert.match(live, /Active/i);
  assert.match(live, /Spending rules/i);
  assert.match(live, /pause/i);
  assert.match(getRegisterServiceConsequence(true), /Demo only/i);
});