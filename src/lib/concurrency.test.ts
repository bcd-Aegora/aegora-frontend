import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mapWithConcurrency } from "./concurrency";

const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 5));

describe("mapWithConcurrency", () => {
  it("processes every item exactly once", async () => {
    const seen: number[] = [];
    await mapWithConcurrency([1, 2, 3, 4, 5, 6, 7], 3, async (n) => {
      await tick();
      seen.push(n);
    });
    assert.deepEqual([...seen].sort(), [1, 2, 3, 4, 5, 6, 7]);
  });

  it("never runs more than `limit` workers at once, and does use the full limit", async () => {
    let inFlight = 0;
    let peak = 0;
    await mapWithConcurrency(Array.from({ length: 20 }, (_, i) => i), 4, async () => {
      inFlight += 1;
      peak = Math.max(peak, inFlight);
      await tick();
      inFlight -= 1;
    });
    assert.equal(peak, 4);
  });

  it("handles an empty list and a limit larger than the list", async () => {
    await mapWithConcurrency([], 6, async () => assert.fail("should not run"));
    const seen: string[] = [];
    await mapWithConcurrency(["a", "b"], 10, async (s) => {
      seen.push(s);
    });
    assert.deepEqual(seen.sort(), ["a", "b"]);
  });

  it("rejects an invalid limit", async () => {
    await assert.rejects(() => mapWithConcurrency([1], 0, async () => {}), RangeError);
    await assert.rejects(() => mapWithConcurrency([1], 1.5, async () => {}), RangeError);
  });
});
