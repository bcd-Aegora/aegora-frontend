export type AgentStatus = "ACTIVE" | "PAUSED" | "REVOKED";

export type WalletCustody = "TEST_BOUNDED" | "SELF_CUSTODY" | "CUSTODIAL";

export type Agent = {
  id: string;
  name: string;
  status: AgentStatus;
  walletLabel: string;
  walletAddress: string | null;
  walletProvider: string | null;
  walletCustody: WalletCustody | null;
  network: string;
  updatedAt: string;
};
