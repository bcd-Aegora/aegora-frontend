import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { INITIAL_LIFECYCLE_STATE, lifecycleReducer, type LifecycleState } from "./lifecycleState";

const busy: LifecycleState = { busyId: "agt_a", confirmingId: "agt_a", feedback: null };

describe("lifecycleReducer", () => {
  it("opens and closes the revoke confirmation for one agent", () => {
    const asked = lifecycleReducer(INITIAL_LIFECYCLE_STATE, { type: "ask-revoke", id: "agt_a" });
    assert.equal(asked.confirmingId, "agt_a");
    assert.equal(lifecycleReducer(asked, { type: "cancel-revoke" }).confirmingId, null);
  });

  it("moving the confirmation to another agent replaces it", () => {
    const first = lifecycleReducer(INITIAL_LIFECYCLE_STATE, { type: "ask-revoke", id: "agt_a" });
    assert.equal(lifecycleReducer(first, { type: "ask-revoke", id: "agt_b" }).confirmingId, "agt_b");
  });

  it("ignores a new confirmation while a request is in flight", () => {
    assert.equal(lifecycleReducer(busy, { type: "ask-revoke", id: "agt_b" }).confirmingId, "agt_a");
  });

  it("start marks the agent busy and clears old feedback", () => {
    const before: LifecycleState = { ...INITIAL_LIFECYCLE_STATE, feedback: { tone: "danger", text: "old" } };
    const next = lifecycleReducer(before, { type: "start", id: "agt_a" });
    assert.equal(next.busyId, "agt_a");
    assert.equal(next.feedback, null);
  });

  it("ignores start while another request is in flight", () => {
    assert.equal(lifecycleReducer(busy, { type: "start", id: "agt_b" }), busy);
  });

  it("success clears busy and the confirmation and records the message", () => {
    const next = lifecycleReducer(busy, { type: "succeeded", text: "done" });
    assert.deepEqual(next, { busyId: null, confirmingId: null, feedback: { tone: "success", text: "done" } });
  });

  it("failure clears busy, keeps the confirmation open, and shows the error", () => {
    const next = lifecycleReducer(busy, { type: "failed", tone: "danger", text: "nope" });
    assert.deepEqual(next, { busyId: null, confirmingId: "agt_a", feedback: { tone: "danger", text: "nope" } });
  });

  it("clear-feedback removes only the feedback", () => {
    const next = lifecycleReducer(
      { busyId: null, confirmingId: "agt_a", feedback: { tone: "success", text: "x" } },
      { type: "clear-feedback" },
    );
    assert.deepEqual(next, { busyId: null, confirmingId: "agt_a", feedback: null });
  });
});
