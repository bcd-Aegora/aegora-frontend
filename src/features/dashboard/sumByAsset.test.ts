import assert from "node:assert/strict";
import test from "node:test";
import { formatTotals, sumByAsset } from "./sumByAsset";

test("sums within one asset", () => {
  assert.deepEqual(sumByAsset([{ amount: "1.50", asset: "USDC" }, { amount: "2.25", asset: "USDC" }]), [["USDC", 3.75]]);
});

test("never adds different assets together", () => {
  const totals = sumByAsset([{ amount: "5.00", asset: "USDC" }, { amount: "3.00", asset: "DAI" }]);
  assert.equal(totals.length, 2);
  assert.equal(formatTotals(totals, "USDC"), "5.00 USDC + 3.00 DAI");
});

test("an empty list reads as zero in the fallback asset", () => {
  assert.equal(formatTotals(sumByAsset([]), "USDC"), "0.00 USDC");
  assert.equal(formatTotals(sumByAsset([]), null), "—");
});
