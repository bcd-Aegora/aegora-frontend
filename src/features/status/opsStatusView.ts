import type { StatusTone } from "@/components/ui";
import type {
  ApiOpsStatus,
  ApiOpsWalletRole,
  OpsOverall,
} from "@/lib/api/types";
import { baseUnitsToDisplay } from "@/lib/money";

export const OVERALL_COPY: Record<
  OpsOverall,
  { label: string; tone: StatusTone; summary: string }
> = {
  ok: {
    label: "Healthy",
    tone: "success",
    summary: "Payments can settle. Nothing needs attention.",
  },
  warning: {
    label: "Needs attention",
    tone: "warning",
    summary:
      "Payments can still settle, but something below will stop them if left alone.",
  },
  critical: {
    label: "Action required",
    tone: "danger",
    summary:
      "Something is stopping payments or left one in an unknown state. Start at the top.",
  },
};

export const WALLET_ROLE_COPY: Record<
  ApiOpsWalletRole,
  { label: string; does: string }
> = {
  REGISTRAR: {
    label: "Registrar",
    does: "Syncs agents, policies and providers on chain",
  },
  PAYMENT_AUTHORIZER: {
    label: "Payment authorizer",
    does: "Signs each payment's authorization",
  },
  SETTLEMENT_SIGNER: {
    label: "Settlement signer",
    does: "Sends the settlement transaction",
  },
  FUND_MANAGER: {
    label: "Fund Manager",
    does: "Tops up agent vaults with USDC",
  },
};

const EXPLORER: Record<number, string> = {
  84532: "https://sepolia.basescan.org",
  8453: "https://basescan.org",
};

export function explorerAddressUrl(
  chainId: number | undefined,
  address: string,
): string | null {
  const base = chainId === undefined ? undefined : EXPLORER[chainId];
  return base ? `${base}/address/${address}` : null;
}

export function networkName(chainId: number | undefined): string {
  if (chainId === 84532) return "Base Sepolia";
  if (chainId === 8453) return "Base";
  return chainId === undefined ? "Unknown" : `Chain ${chainId}`;
}

/** Wei (18 decimals) to ETH for display, to 4 places, rounded down. Display only. */
export function formatEth(wei: string): string {
  if (!/^\d+$/.test(wei)) return wei;
  const whole = baseUnitsToDisplay(wei, 18);
  const [int, frac = ""] = whole.split(".");
  const short = frac.slice(0, 4).replace(/0+$/, "");
  if (short.length === 0 && frac.length > 0) return `<0.0001 ETH`;
  return `${short ? `${int}.${short}` : int} ETH`;
}

export function formatUsdc(baseUnits: string): string {
  return `${baseUnitsToDisplay(baseUnits)} USDC`;
}

export function formatAge(seconds: number): string {
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  return `${Math.floor(seconds / 3600)}h ago`;
}

export type ChainSummary = { tone: StatusTone; label: string; detail: string };

export function chainSummary(chain: ApiOpsStatus["chain"]): ChainSummary {
  if (!chain.configured) {
    return {
      tone: "neutral",
      label: "Not configured",
      detail: "No blockchain RPC is set, so payments do not settle on chain.",
    };
  }
  if (!chain.reachable) {
    return {
      tone: "danger",
      label: "Unreachable",
      detail: chain.error ?? "The RPC did not answer.",
    };
  }
  return {
    tone: "success",
    label: "Connected",
    detail: `${networkName(chain.chainId)} · block ${chain.blockNumber?.toLocaleString("en-US") ?? "?"} · ${formatAge(chain.blockAgeSeconds ?? 0)}`,
  };
}

/** Successful share of finished payments; null when nothing finished. */
export function settledRate(
  byStatus: ApiOpsStatus["payments"]["byStatus"],
): number | null {
  const finished = byStatus.SETTLED + byStatus.FAILED;
  return finished === 0
    ? null
    : Math.round((byStatus.SETTLED / finished) * 100);
}

/** Auto-refresh interval: frequent enough to watch an incident, light on the RPC (backend caches 15s). */
export const REFRESH_MS = 30_000;
