import type { ApiAgent } from "@/lib/api/types";
import type { Agent } from "./types";

export function mapApiAgent(row: ApiAgent): Agent {
  return {
    id: row.id,
    name: row.name,
    status: row.status,
    walletLabel: row.walletLabel ?? "Test wallet · bounded",
    network: row.network ?? "Base Sepolia",
    updatedAt: row.updatedAt,
  };
}
