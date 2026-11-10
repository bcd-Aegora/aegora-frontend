import type { Agent } from "./types";

/** Demo seed data only — not backed by the API. */
export const INITIAL_AGENTS: Agent[] = [
  {
    id: "agt_research",
    name: "ResearchBot",
    status: "ACTIVE",
    walletLabel: "Test wallet · bounded",
    network: "Base Sepolia",
    updatedAt: "2026-11-03T10:00:00.000Z",
  },
  {
    id: "agt_ops",
    name: "OpsCourier",
    status: "PAUSED",
    walletLabel: "Test wallet · bounded",
    network: "Base Sepolia",
    updatedAt: "2026-11-02T16:20:00.000Z",
  },
  {
    id: "agt_legacy",
    name: "LegacyFetcher",
    status: "REVOKED",
    walletLabel: "Retired test wallet",
    network: "Base Sepolia",
    updatedAt: "2026-10-28T09:15:00.000Z",
  },
];
