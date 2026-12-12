"use client";

import { useEffect, useState } from "react";
import { Notice } from "@/components/ui";
import type { ApiClient } from "@/lib/api/client";
import {
  vaultCoverage,
  type VaultCoverage,
} from "@/features/agents/agentVault";

/**
 * After an ALLOW: warns when the agent's on-chain vault cannot cover the amount, so settling
 * would fail. Advisory only. The decision stays ALLOW; silence when the vault can't be read.
 */
export function VaultCoverageNote({
  api,
  agentId,
  asset,
  amountBaseUnits,
}: {
  api: ApiClient;
  agentId: string;
  asset: string;
  amountBaseUnits: string;
}) {
  const [coverage, setCoverage] = useState<VaultCoverage>({ kind: "unknown" });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const vault = await api.getAgentVault(agentId);
        if (!cancelled)
          setCoverage(vaultCoverage(vault, asset, amountBaseUnits));
      } catch {
        // Advisory: a failed read must not get in the way of the decision shown above.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, agentId, asset, amountBaseUnits]);

  return coverage.kind === "short" ? (
    <Notice tone="warning">{coverage.text}</Notice>
  ) : null;
}
