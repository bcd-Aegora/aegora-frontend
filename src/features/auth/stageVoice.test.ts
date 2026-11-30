import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { stageVoice, VERDICTS } from "./stageVoice";

describe("stageVoice", () => {
  it("shows the face and explanation of the decision being tried", () => {
    assert.deepEqual(stageVoice({ activity: "idle", verdict: "block", greeting: false }), {
      mood: "shut",
      line: VERDICTS.block.line,
    });
  });

  it("keeps the explanation while a field has focus, as it does on page load", () => {
    const voice = stageVoice({ activity: "typing", verdict: "allow", greeting: true });
    assert.deepEqual(voice, { mood: "happy", line: VERDICTS.allow.line });
  });

  it("lets a form problem outrank a decision and a greeting", () => {
    const voice = stageVoice({ activity: "error", verdict: "allow", greeting: true });
    assert.equal(voice.mood, "calm");
    assert.match(voice.line, /Check the message/);
  });

  it("says AERI looks away while the password is visible", () => {
    assert.match(stageVoice({ activity: "private", verdict: "allow", greeting: false }).line, /look away/);
  });

  it("greets, then rests", () => {
    assert.equal(stageVoice({ activity: "idle", verdict: null, greeting: true }).mood, "happy");
    assert.equal(stageVoice({ activity: "idle", verdict: null, greeting: false }).mood, "idle");
  });
});
