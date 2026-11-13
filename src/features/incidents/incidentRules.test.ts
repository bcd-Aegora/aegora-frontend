import assert from "node:assert/strict";
import test from "node:test";
import {
  asSentence,
  activeAgentIncident,
  activeWorkspaceIncident,
  clearConsequences,
  dialogCopy,
  openConsequences,
  upsertIncidentIn,
  validateSummary,
} from "./incidentRules";
import { mapApiIncident } from "./mapApiIncident";
import type { Incident } from "./types";

const base: Incident = {
  id: "inc_1",
  agentId: null,
  status: "ACTIVE",
  summary: "Provider outage",
  openedBy: "user_1",
  openedAt: "2026-11-13T14:02:00.000Z",
  clearedBy: null,
  clearedAt: null,
};

test("mapApiIncident renames subjects and keeps a null agent as workspace scope", () => {
  const mapped = mapApiIncident({
    id: "inc_1",
    workspaceId: "ws_demo",
    agentId: null,
    status: "ACTIVE",
    summary: "Provider outage",
    openedBySubject: "user_1",
    clearedBySubject: null,
    openedAt: "2026-11-13T14:02:00.000Z",
    clearedAt: null,
  });
  assert.deepEqual(mapped, base);
});

test("a reason needs 3 to 280 characters after trimming", () => {
  assert.match(validateSummary("  ok ") ?? "", /at least 3/);
  assert.equal(validateSummary("Odd spend"), null);
  assert.match(validateSummary("x".repeat(281)) ?? "", /280/);
});

test("selectors find only active incidents of the right scope", () => {
  const agentOne: Incident = { ...base, id: "inc_2", agentId: "agt_1" };
  const cleared: Incident = { ...base, id: "inc_3", status: "CLEARED" };
  assert.equal(activeWorkspaceIncident([agentOne, cleared]), null);
  assert.equal(activeWorkspaceIncident([agentOne, base])?.id, "inc_1");
  assert.equal(activeAgentIncident([base, agentOne], "agt_1")?.id, "inc_2");
  assert.equal(activeAgentIncident([base], "agt_1"), null);
});

test("upsert replaces by id or prepends a new incident", () => {
  const cleared: Incident = { ...base, status: "CLEARED" };
  assert.deepEqual(upsertIncidentIn([base], cleared), [cleared]);
  const other: Incident = { ...base, id: "inc_9" };
  assert.deepEqual(upsertIncidentIn([base], other).map((i) => i.id), ["inc_9", "inc_1"]);
});

test("consequences name the scope and never promise more than the API guarantees", () => {
  const workspace = openConsequences({ kind: "workspace" });
  assert.match(workspace[0], /Every new payment request in this workspace will be BLOCKED/);
  assert.ok(workspace.some((line) => /already settled are not reversed/.test(line)));
  assert.ok(!workspace.some((line) => /pending/i.test(line)));
  const agent = openConsequences({ kind: "agent", agentId: "agt_1", agentName: "Scout" });
  assert.match(agent[0], /from Scout will be BLOCKED/);
  assert.match(clearConsequences({ kind: "workspace" })[0], /checked against spending rules again/);
});

test("dialog copy differs by mode and scope", () => {
  assert.deepEqual(dialogCopy("open", { kind: "workspace" }), {
    title: "Stop all payments?",
    confirm: "Stop all payments",
    cancel: "Keep running",
  });
  assert.equal(dialogCopy("clear", { kind: "agent", agentId: "a", agentName: "Scout" }).confirm, "Unfreeze Scout");
});

test("asSentence adds a full stop only when the text does not already end a sentence", () => {
  assert.equal(asSentence("Drill"), "Drill.");
  assert.equal(asSentence("Outage."), "Outage.");
  assert.equal(asSentence("Why?"), "Why?");
  assert.equal(asSentence("  x  "), "x.");
});
