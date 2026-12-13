import type { Agent } from "./types";

/** Demo seed data only — not backed by the API. */
export const INITIAL_AGENTS: Agent[] = [
  {
    id: "agt_research",
    name: "ResearchBot",
    status: "ACTIVE",
    walletLabel: "Test wallet · bounded",
    walletAddress: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
    walletProvider: "aegora-test-wallet",
    walletCustody: "TEST_BOUNDED",
    network: "Base Sepolia",
    updatedAt: "2026-11-03T10:00:00.000Z",
  },
  {
    id: "agt_ops",
    name: "OpsCourier",
    status: "PAUSED",
    walletLabel: "Test wallet · bounded",
    walletAddress: null,
    walletProvider: "aegora-test-wallet",
    walletCustody: "TEST_BOUNDED",
    network: "Base Sepolia",
    updatedAt: "2026-11-02T16:20:00.000Z",
  },
  {
    id: "agt_legacy",
    name: "LegacyFetcher",
    status: "REVOKED",
    walletLabel: "Retired test wallet",
    walletAddress: null,
    walletProvider: "aegora-test-wallet",
    walletCustody: "TEST_BOUNDED",
    network: "Base Sepolia",
    updatedAt: "2026-10-28T09:15:00.000Z",
  },
];
