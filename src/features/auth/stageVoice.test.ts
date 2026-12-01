import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { organizationStageIdleLine, stageVoice } from "./stageVoice";

describe("stageVoice", () => {
  it("lets a form problem outrank a greeting", () => {
    const voice = stageVoice({ activity: "error", greeting: true });
    assert.equal(voice.mood, "calm");
    assert.match(voice.line, /review the message above/);
  });

  it("says AERI looks away while the password is visible", () => {
    assert.match(stageVoice({ activity: "private", greeting: false }).line, /look away/);
  });

  it("greets, then rests", () => {
    assert.equal(stageVoice({ activity: "idle", greeting: true }).mood, "happy");
    assert.match(stageVoice({ activity: "idle", greeting: true }).line, /Welcome to Aegora/);
    assert.equal(stageVoice({ activity: "idle", greeting: false }).mood, "idle");
    assert.match(stageVoice({ activity: "idle", greeting: false }).line, /Tap AERI/);
  });

  it("stays with the visitor while they type", () => {
    assert.match(stageVoice({ activity: "typing", greeting: false }).line, /Take your time/);
  });
});

describe("organizationStageIdleLine", () => {
  it("keeps OIDC stage language on policy, not form coaching", () => {
    assert.match(organizationStageIdleLine(false), /Policy decides/);
    assert.match(organizationStageIdleLine(true), /Ready when you are/);
  });
});
