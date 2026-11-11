// src/components/aeri/prewarm.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { prewarmAeri, resetPrewarmForTests } from "./prewarm";

test("starts both the model fetch and the scene import once", async () => {
  resetPrewarmForTests();
  let fetches = 0;
  let imports = 0;
  const deps = {
    fetchModel: async () => { fetches++; },
    importScene: async () => { imports++; },
  };
  await prewarmAeri(deps);
  await prewarmAeri(deps);
  assert.equal(fetches, 1);
  assert.equal(imports, 1);
});

test("never rejects when a prefetch fails", async () => {
  resetPrewarmForTests();
  await assert.doesNotReject(
    prewarmAeri({
      fetchModel: async () => { throw new Error("offline"); },
      importScene: async () => undefined,
    }),
  );
});
