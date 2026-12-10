import assert from "node:assert/strict";
import { test } from "node:test";
import { forgetLegacyDemoModes, legacyDemoModeKeys } from "./legacyDemoMode";

function fakeStorage(initial: Record<string, string>) {
  const data = new Map(Object.entries(initial));
  return { data, removeItem: (key: string) => void data.delete(key) };
}

test("lists every saved demo-mode key the console used", () => {
  assert.deepEqual(legacyDemoModeKeys("ws_1"), [
    "aegora:approvals:mode-v1:ws_1",
    "aegora.demoCatalog.mode.v1:ws_1",
    "aegora-f17-demo-view",
  ]);
});

test("removes saved demo modes but keeps saved sample data", () => {
  const storage = fakeStorage({
    "aegora:approvals:mode-v1:ws_1": "demo",
    "aegora.demoCatalog.mode.v1:ws_1": "demo",
    "aegora-f17-demo-view": "demo",
    "aegora.demoCatalog.v1:ws_1": "{\"providers\":[],\"services\":[]}",
  });
  forgetLegacyDemoModes("ws_1", storage);
  assert.deepEqual([...storage.data.keys()], ["aegora.demoCatalog.v1:ws_1"]);
});

test("never throws when storage is missing or refuses", () => {
  assert.doesNotThrow(() => forgetLegacyDemoModes("ws_1", null));
  assert.doesNotThrow(() =>
    forgetLegacyDemoModes("ws_1", { removeItem: () => { throw new Error("denied"); } }),
  );
});
