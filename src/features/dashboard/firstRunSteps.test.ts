import assert from "node:assert/strict";
import test from "node:test";
import { firstRunComplete, firstRunSteps } from "./firstRunSteps";

const states = (i: Parameters<typeof firstRunSteps>[0]) => firstRunSteps(i).map((s) => s.state);

test("a fresh workspace has three open steps", () => {
  assert.deepEqual(states({ agentCount: 0, agentsWithActivePolicy: 0, requestCount: 0 }), ["todo", "todo", "todo"]);
});

test("steps tick from data", () => {
  assert.deepEqual(states({ agentCount: 1, agentsWithActivePolicy: 1, requestCount: 0 }), ["done", "done", "todo"]);
  assert.equal(firstRunComplete(firstRunSteps({ agentCount: 1, agentsWithActivePolicy: 1, requestCount: 4 })), true);
});

test("an unloaded policy count is unknown and never completes the checklist", () => {
  const steps = firstRunSteps({ agentCount: 1, agentsWithActivePolicy: null, requestCount: 3 });
  assert.equal(steps[1].state, "unknown");
  assert.equal(firstRunComplete(steps), false);
});

test("with no agents the policy step is todo even if the count could not load", () => {
  assert.equal(firstRunSteps({ agentCount: 0, agentsWithActivePolicy: null, requestCount: 0 })[1].state, "todo");
});

test("agents without any active policy leave the policy step open", () => {
  assert.equal(firstRunSteps({ agentCount: 2, agentsWithActivePolicy: 0, requestCount: 0 })[1].state, "todo");
});
