import type { ReasonCode } from "@/lib/domain/decision";

export type RiskSeverity = "info" | "warning" | "critical";

export type RiskEvent = {
  id: string;
  occurredAt: string;
  kind: "Duplicate / replay" | "Velocity" | "Repeated failures" | "Amount or recipient change" | "Incident";
  severity: RiskSeverity;
  agentName: string;
  summary: string;
  reasonCode?: ReasonCode;
  transactionId?: string;
};

export type EvidenceAnchor = {
  id: string;
  kind: "Policy commitment" | "Receipt anchor";
  subject: string;
  hash: string;
  chainTx: string;
  network: string;
  anchoredAt: string;
};

/** Illustrative risk feed (PRD F09). Not backed by the API. */
export const RISK_EVENTS: readonly RiskEvent[] = [
  {
    id: "rsk_014",
    occurredAt: "2026-11-04T10:10:00.000Z",
    kind: "Amount or recipient change",
    severity: "critical",
    agentName: "ResearchBot",
    summary: "40.00 USDC to an unverified provider, 160x the agent's median request. Refused.",
    reasonCode: "PER_TX_LIMIT_EXCEEDED",
    transactionId: "txn_0110",
  },
  {
    id: "rsk_013",
    occurredAt: "2026-11-04T09:41:00.000Z",
    kind: "Amount or recipient change",
    severity: "warning",
    agentName: "ResearchBot",
    summary: "12.00 USDC request is 6x the agent's median. Sent to a human for review.",
    reasonCode: "APPROVAL_REQUIRED",
    transactionId: "txn_0108",
  },
  {
    id: "rsk_012",
    occurredAt: "2026-11-04T09:05:30.000Z",
    kind: "Duplicate / replay",
    severity: "warning",
    agentName: "ResearchBot",
    summary: "A retry reused txn_0105's idempotency key. The second payment was refused.",
    reasonCode: "DUPLICATE_REQUEST",
    transactionId: "txn_0106",
  },
  {
    id: "rsk_011",
    occurredAt: "2026-11-04T08:30:00.000Z",
    kind: "Incident",
    severity: "info",
    agentName: "OpsCourier",
    summary: "A paused agent attempted a payment. It failed closed.",
    reasonCode: "AGENT_INACTIVE",
    transactionId: "txn_0102",
  },
  {
    id: "rsk_009",
    occurredAt: "2026-11-03T18:00:00.000Z",
    kind: "Repeated failures",
    severity: "warning",
    agentName: "ResearchBot",
    summary: "Lumen Reports returned errors on 3 of the last 10 paid requests.",
  },
];

/** Illustrative on-chain evidence (PRD F12). Hashes only; sensitive payloads stay off-chain. */
export const EVIDENCE_ANCHORS: readonly EvidenceAnchor[] = [
  {
    id: "anc_007",
    kind: "Receipt anchor",
    subject: "txn_0107 · Deep search · 3.00 USDC",
    hash: "0x13f7c0a58e2d9b4617ca3e85d0f192b6",
    chainTx: "0xe91c4a7d03b8f65290ad1c47e3b9f580d6a2c714",
    network: "Base Sepolia",
    anchoredAt: "2026-11-04T09:27:00.000Z",
  },
  {
    id: "anc_006",
    kind: "Receipt anchor",
    subject: "txn_0105 · News digest · 0.10 USDC",
    hash: "0x58e0c2a97d3f1b46ac9e5d0183f7b2c4",
    chainTx: "0x3a6f1d8c0e95b27a41cd8f03e6a9b5d712c0e849",
    network: "Base Sepolia",
    anchoredAt: "2026-11-04T09:07:00.000Z",
  },
  {
    id: "anc_005",
    kind: "Receipt anchor",
    subject: "txn_0104 · Market snapshot · 0.25 USDC",
    hash: "0xe17a3c90d54f2b8861ac0e7d39f5b142",
    chainTx: "0x72d0a4e91c5b83f6a20d7c14e9b5f3a8061c2d95",
    network: "Base Sepolia",
    anchoredAt: "2026-11-04T09:04:00.000Z",
  },
  {
    id: "anc_004",
    kind: "Policy commitment",
    subject: "ResearchBot · policy v3",
    hash: "0x8e41c7a09d52f3b6e10a4c97d38b5f2a",
    chainTx: "0x0d82b6e3a914c75f20ae8d1b36c9f7405e2a1b68",
    network: "Base Sepolia",
    anchoredAt: "2026-11-02T14:02:00.000Z",
  },
];
