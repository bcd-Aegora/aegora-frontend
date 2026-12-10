import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { noteDataChanged, subscribe } from "./dataRevision";

/** The hook reads the revision; these cases pin the notification contract it depends on. */
describe("dataRevision", () => {
  it("tells every listener that data changed", () => {
    let first = 0;
    let second = 0;
    const stopFirst = subscribe(() => (first += 1));
    const stopSecond = subscribe(() => (second += 1));
    noteDataChanged();
    stopFirst();
    stopSecond();
    assert.equal(first, 1);
    assert.equal(second, 1);
  });

  it("stops telling a listener that unsubscribed", () => {
    let calls = 0;
    const stop = subscribe(() => (calls += 1));
    noteDataChanged();
    stop();
    noteDataChanged();
    assert.equal(calls, 1);
  });

  it("tells a listener again on every later change", () => {
    let calls = 0;
    const stop = subscribe(() => (calls += 1));
    noteDataChanged();
    noteDataChanged();
    noteDataChanged();
    stop();
    assert.equal(calls, 3);
  });
});
