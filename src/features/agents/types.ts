export type AgentStatus = "ACTIVE" | "PAUSED" | "REVOKED";

export type Agent = {
  id: string;
  name: string;
  status: AgentStatus;
  walletLabel: string;
  network: string;
  updatedAt: string;
};
