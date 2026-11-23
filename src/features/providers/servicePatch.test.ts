import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildServicePatch } from "./servicePatch";

describe("buildServicePatch", () => {
  const service = { name: "Feed", categoryRaw: "data" };

  it("returns null when nothing changed", () => {
    assert.equal(buildServicePatch(service, { name: "Feed", category: "data" }), null);
    assert.equal(buildServicePatch(service, { name: "  Feed ", category: " data " }), null);
  });

  it("sends only the name when only the name changed", () => {
    assert.deepEqual(buildServicePatch(service, { name: "Research feed", category: "data" }), {
      name: "Research feed",
    });
  });

  it("sends only the category when only the category changed", () => {
    assert.deepEqual(buildServicePatch(service, { name: "Feed", category: "research" }), {
      category: "research",
    });
  });

  it("sends null to clear the category", () => {
    assert.deepEqual(buildServicePatch(service, { name: "Feed", category: "  " }), { category: null });
  });

  it("treats a missing category and an empty one as the same", () => {
    assert.equal(buildServicePatch({ name: "Feed", categoryRaw: null }, { name: "Feed", category: "" }), null);
    assert.equal(buildServicePatch({ name: "Feed" }, { name: "Feed", category: "" }), null);
  });
});
