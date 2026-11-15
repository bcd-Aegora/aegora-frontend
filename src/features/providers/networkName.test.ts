import assert from "node:assert/strict";
import test from "node:test";
import { formatNetwork } from "./networkName";

test("known networks get a readable name with the id kept", () => {
  assert.equal(formatNetwork("eip155:84532"), "Base Sepolia (eip155:84532)");
  assert.equal(formatNetwork("eip155:8453"), "Base (eip155:8453)");
  assert.equal(formatNetwork("eip155:1"), "Ethereum (eip155:1)");
});

test("an unknown or malformed id is returned unchanged", () => {
  assert.equal(formatNetwork("solana:mainnet"), "solana:mainnet");
  assert.equal(formatNetwork("not-a-network"), "not-a-network");
  assert.equal(formatNetwork(""), "");
});

test("prototype property names are not treated as networks", () => {
  assert.equal(formatNetwork("constructor"), "constructor");
  assert.equal(formatNetwork("toString"), "toString");
});

test("surrounding spaces are ignored when matching", () => {
  assert.equal(formatNetwork(" eip155:84532 "), "Base Sepolia (eip155:84532)");
});
