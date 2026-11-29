import type { ApiAgent } from "@/lib/api/types";
import type { Agent, WalletCustody } from "./types";

export function mapApiAgent(row: ApiAgent): Agent {
  return {
    id: row.id,
    name: row.name,
    status: row.status,
    walletLabel: row.walletLabel ?? "Test wallet · bounded",
    walletAddress: row.walletAddress ?? null,
    walletProvider: row.walletProvider ?? null,
    walletCustody: (row.walletCustody as WalletCustody | null | undefined) ?? null,
    network: row.network ?? "Base Sepolia",
    updatedAt: row.updatedAt,
  };
}
