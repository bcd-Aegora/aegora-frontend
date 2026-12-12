import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ApiAgentVault, ApiAgentVaultAsset } from "@/lib/api/types";
import {
  formatVaultAmount,
  usedTodayPercent,
  vaultCoverage,
} from "./agentVault";

const asset = (o: Partial<ApiAgentVaultAsset> = {}): ApiAgentVaultAsset => ({
  symbol: "USDC",
  address: "0xusdc",
  balanceBaseUnits: "5000000",
  dailyLimitBaseUnits: "10000000",
  spentTodayBaseUnits: "7000000",
  remainingTodayBaseUnits: "3000000",
  spendableNowBaseUnits: "3000000",
  ...o,
});

const vault = (o: Partial<ApiAgentVault> = {}): ApiAgentVault => ({
  agentId: "agt_1",
  checkedAt: "2026-12-11T10:00:00.000Z",
  availability: "ok",
  vault: {
    chainId: 84532,
    vaultAddress: "0xv",
    vaultPaused: false,
    agentStatus: "ACTIVE",
    revokedLocally: false,
  },
  policy: null,
  autoFundCapBaseUnits: null,
  assets: [asset()],
  issues: [],
  dailyResetAt: "2026-12-12T00:00:00.000Z",
  ...o,
});

describe("vaultCoverage", () => {
  it("is covered when balance and today's remainder both cover the amount", () => {
    assert.deepEqual(vaultCoverage(vault(), "USDC", "3000000"), {
      kind: "covered",
    });
    assert.deepEqual(vaultCoverage(vault(), "usdc", "1"), { kind: "covered" });
  });

  it("is short on balance before the daily limit", () => {
    const result = vaultCoverage(vault(), "USDC", "6000000");
    assert.equal(result.kind, "short");
    assert.match(
      result.kind === "short" ? result.text : "",
      /holds 5 USDC, less than this 6 USDC/,
    );
  });

  it("is short on today's limit when the balance is enough", () => {
    const result = vaultCoverage(vault(), "USDC", "4000000");
    assert.equal(result.kind, "short");
    assert.match(
      result.kind === "short" ? result.text : "",
      /Only 3 USDC of today's on-chain limit/,
    );
  });

  it("is short when the vault is paused", () => {
    const paused = vault({
      vault: {
        chainId: 84532,
        vaultAddress: "0xv",
        vaultPaused: true,
        agentStatus: "ACTIVE",
        revokedLocally: false,
      },
    });
    assert.equal(vaultCoverage(paused, "USDC", "1").kind, "short");
  });

  it("is unknown when the vault could not be read, the asset is not held, or the amount is not an integer", () => {
    assert.equal(
      vaultCoverage(vault({ availability: "unreachable" }), "USDC", "1").kind,
      "unknown",
    );
    assert.equal(vaultCoverage(vault(), "EURC", "1").kind, "unknown");
    assert.equal(vaultCoverage(vault(), "USDC", "1.5").kind, "unknown");
  });

  it("compares large amounts exactly", () => {
    const big = vault({
      assets: [
        asset({
          balanceBaseUnits: "9007199254740993",
          remainingTodayBaseUnits: "9007199254740993",
        }),
      ],
    });
    assert.equal(
      vaultCoverage(big, "USDC", "9007199254740993").kind,
      "covered",
    );
    assert.equal(vaultCoverage(big, "USDC", "9007199254740994").kind, "short");
  });
});

describe("display helpers", () => {
  it("formats base units", () => {
    assert.equal(formatVaultAmount("2500000", "USDC"), "2.5 USDC");
  });

  it("caps the used-today share at 100 and handles a zero limit", () => {
    assert.equal(usedTodayPercent(asset()), 70);
    assert.equal(
      usedTodayPercent(asset({ spentTodayBaseUnits: "20000000" })),
      100,
    );
    assert.equal(usedTodayPercent(asset({ dailyLimitBaseUnits: "0" })), 0);
  });
});
