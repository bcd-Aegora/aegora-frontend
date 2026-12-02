import assert from "node:assert/strict";
import test from "node:test";
import { firstRunComplete, firstRunProgress, firstRunSteps } from "./firstRunSteps";

type In = Parameters<typeof firstRunSteps>[0];
const base: In = { agentCount: 0, agentsWithActivePolicy: 0, policyLoadFailures: 0, requestCount: 0 };
const states = (over: Partial<In>) => firstRunSteps({ ...base, ...over }).map((s) => s.state);

test("a fresh workspace has three open steps", () => {
  assert.deepEqual(states({}), ["todo", "todo", "todo"]);
});

test("steps tick from data", () => {
  assert.deepEqual(states({ agentCount: 1, agentsWithActivePolicy: 1 }), ["done", "done", "todo"]);
  assert.equal(firstRunComplete(firstRunSteps({ ...base, agentCount: 1, agentsWithActivePolicy: 1, requestCount: 4 })), true);
});

test("a failed policy load with no active policy seen is unknown and never completes the checklist", () => {
  const steps = firstRunSteps({ ...base, agentCount: 2, policyLoadFailures: 1, requestCount: 3 });
  assert.equal(steps[1].state, "unknown");
  assert.equal(firstRunComplete(steps), false);
});

test("one loaded active policy is enough even if another agent's load failed", () => {
  assert.equal(states({ agentCount: 2, agentsWithActivePolicy: 1, policyLoadFailures: 1 })[1], "done");
});

test("with no agents the policy step is todo even if a load failed", () => {
  assert.equal(states({ policyLoadFailures: 1 })[1], "todo");
});

test("agents without any active policy and no failures leave the policy step open", () => {
  assert.equal(states({ agentCount: 2 })[1], "todo");
});

test("progress counts done steps and points at the first open one", () => {
  assert.deepEqual(firstRunProgress(firstRunSteps(base)), { done: 0, total: 3, nextId: "agent" });
  assert.deepEqual(firstRunProgress(firstRunSteps({ ...base, agentCount: 1 })), { done: 1, total: 3, nextId: "policy" });
  assert.deepEqual(
    firstRunProgress(firstRunSteps({ ...base, agentCount: 1, agentsWithActivePolicy: 1, requestCount: 1 })),
    { done: 3, total: 3, nextId: null },
  );
});

test("an unknown policy step is not counted as done but is still the next thing to check", () => {
  const progress = firstRunProgress(firstRunSteps({ ...base, agentCount: 2, policyLoadFailures: 1 }));
  assert.equal(progress.done, 1);
  assert.equal(progress.nextId, "policy");
});
