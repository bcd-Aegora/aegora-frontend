import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DEFAULT_VIEW, VIEW_KEY, parseView, readView, writeView } from "./policyView";

const memory = (initial: Record<string, string> = {}) => {
  const data = { ...initial };
  return {
    data,
    getItem: (key: string) => data[key] ?? null,
    setItem: (key: string, value: string) => {
      data[key] = value;
    },
  };
};

const broken = {
  getItem: (): string | null => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
};

describe("policy view preference", () => {
  it("starts with cards", () => assert.equal(DEFAULT_VIEW, "cards"));

  it("accepts only the two known views", () => {
    assert.equal(parseView("list"), "list");
    assert.equal(parseView("cards"), "cards");
    assert.equal(parseView("table"), DEFAULT_VIEW);
    assert.equal(parseView(null), DEFAULT_VIEW);
  });

  it("remembers the chosen view", () => {
    const storage = memory();
    writeView("list", storage);
    assert.equal(storage.data[VIEW_KEY], "list");
    assert.equal(readView(storage), "list");
  });

  it("still works for the page session when storage is blocked", () => {
    writeView("list", broken);
    assert.equal(readView(broken), "list");
    writeView("cards", broken);
    assert.equal(readView(broken), "cards");
  });
});
