import assert from "node:assert/strict";
import { test } from "node:test";
import type { Incident } from "@/features/incidents/types";
import { activeIncidentRows } from "./auditIncidents";

const inc = (over: Partial<Incident> & Pick<Incident, "id">): Incident => ({
  agentId: null,
  status: "ACTIVE",
  summary: "Suspected key leak",
  openedBy: "user_owner",
  openedAt: "2026-11-13T10:00:00.000Z",
  clearedBy: null,
  clearedAt: null,
  ...over,
});

test("keeps only active incidents, newest first", () => {
  const rows = activeIncidentRows(
    [
      inc({ id: "old", openedAt: "2026-11-12T10:00:00.000Z" }),
      inc({ id: "cleared", status: "CLEARED" }),
      inc({ id: "new", openedAt: "2026-11-13T12:00:00.000Z" }),
    ],
    new Map(),
  );
  assert.deepEqual(rows.map((r) => r.id), ["new", "old"]);
});

test("labels workspace-wide and agent scopes", () => {
  const rows = activeIncidentRows(
    [inc({ id: "a" }), inc({ id: "b", agentId: "agt_1" }), inc({ id: "c", agentId: "agt_x" })],
    new Map([["agt_1", "ResearchBot"]]),
  );
  const byId = Object.fromEntries(rows.map((r) => [r.id, r.scope]));
  assert.equal(byId.a, "All payments");
  assert.equal(byId.b, "ResearchBot");
  assert.equal(byId.c, "agt_x");
});
