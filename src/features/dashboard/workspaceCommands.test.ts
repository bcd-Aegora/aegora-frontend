import assert from "node:assert/strict";
import { test } from "node:test";
import { workspaceCommands } from "./workspaceCommands";

test("offers Create workspace to organization sign-ins", () => {
  const [command] = workspaceCommands(true);
  assert.equal(command.label, "Create workspace");
  assert.equal(command.href, "/workspaces/new");
  assert.match(command.keywords, /new/);
});

test("offers nothing to demo sessions, which cannot create workspaces", () => {
  assert.deepEqual(workspaceCommands(false), []);
});
