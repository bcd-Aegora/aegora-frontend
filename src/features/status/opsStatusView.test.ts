import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  chainSummary,
  explorerAddressUrl,
  formatAge,
  formatEth,
  formatUsdc,
  networkName,
  settledRate,
} from "./opsStatusView";

describe("formatEth", () => {
  it("shows whole and fractional ETH to 4 places, rounded down", () => {
    assert.equal(formatEth("0"), "0 ETH");
    assert.equal(formatEth("1000000000000000000"), "1 ETH");
    assert.equal(formatEth("2000000000000000"), "0.002 ETH");
    assert.equal(formatEth("123456789000000000"), "0.1234 ETH");
  });

  it("does not show dust as zero", () => {
    assert.equal(formatEth("1"), "<0.0001 ETH");
  });

  it("passes through a value that is not an integer string", () => {
    assert.equal(formatEth("n/a"), "n/a");
  });
});

describe("formatUsdc", () => {
  it("converts 6-decimal base units", () => {
    assert.equal(formatUsdc("10000000"), "10 USDC");
    assert.equal(formatUsdc("1500000"), "1.5 USDC");
  });
});

describe("formatAge", () => {
  it("uses the largest whole unit", () => {
    assert.equal(formatAge(5), "5s ago");
    assert.equal(formatAge(125), "2m ago");
    assert.equal(formatAge(7300), "2h ago");
  });
});

describe("network and explorer", () => {
  it("names Base Sepolia and links its explorer", () => {
    assert.equal(networkName(84532), "Base Sepolia");
    assert.equal(
      explorerAddressUrl(84532, "0xabc"),
      "https://sepolia.basescan.org/address/0xabc",
    );
  });

  it("has no explorer link for an unknown chain", () => {
    assert.equal(explorerAddressUrl(31337, "0xabc"), null);
    assert.equal(explorerAddressUrl(undefined, "0xabc"), null);
    assert.equal(networkName(31337), "Chain 31337");
  });
});

describe("chainSummary", () => {
  const base = { wallets: [], autoFundCapBaseUnits: null };

  it("is neutral when no RPC is configured", () => {
    assert.equal(
      chainSummary({ ...base, configured: false, reachable: false }).tone,
      "neutral",
    );
  });

  it("is danger with the reason when the RPC is unreachable", () => {
    const summary = chainSummary({
      ...base,
      configured: true,
      reachable: false,
      error: "timeout",
    });
    assert.equal(summary.tone, "danger");
    assert.equal(summary.detail, "timeout");
  });

  it("describes the head when connected", () => {
    const summary = chainSummary({
      ...base,
      configured: true,
      reachable: true,
      chainId: 84532,
      blockNumber: 1234567,
      blockAgeSeconds: 3,
    });
    assert.equal(summary.tone, "success");
    assert.equal(summary.detail, "Base Sepolia · block 1,234,567 · 3s ago");
  });
});

describe("settledRate", () => {
  const counts = {
    CREATED: 0,
    SUBMITTED: 0,
    SETTLED: 0,
    FAILED: 0,
    UNCERTAIN: 0,
  };

  it("is null when nothing finished", () => {
    assert.equal(settledRate(counts), null);
  });

  it("is the settled share of finished payments", () => {
    assert.equal(settledRate({ ...counts, SETTLED: 3, FAILED: 1 }), 75);
  });
});
