import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertWalletNetworkMatches,
  type Eip1193Provider,
} from "./wallet-network";

function providerWithChainId(chainId: unknown): Eip1193Provider {
  return {
    request: async ({ method }) => {
      assert.equal(method, "eth_chainId");
      return chainId;
    },
  };
}

describe("assertWalletNetworkMatches", () => {
  it("accepts the chain ID supplied by the PaymentManager payload", async () => {
    await assertWalletNetworkMatches(providerWithChainId("0x7a69"), 31337);
  });

  it("rejects a wallet connected to a different chain", async () => {
    await assert.rejects(
      assertWalletNetworkMatches(providerWithChainId("0xaa36a7"), 31337),
      /requires chain ID 31337/,
    );
  });

  it("rejects malformed wallet and payment chain IDs", async () => {
    await assert.rejects(
      assertWalletNetworkMatches(providerWithChainId("31337"), 31337),
      /wallet returned an invalid network ID/,
    );
    await assert.rejects(
      assertWalletNetworkMatches(providerWithChainId("0x7a69"), 1.5),
      /payment authorization has an invalid network ID/i,
    );
  });
});
