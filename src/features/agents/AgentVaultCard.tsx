"use client";

import { useEffect, useState } from "react";
import {
  Button,
  Card,
  Facts,
  Meter,
  Notice,
  SectionHeading,
  StatusBadge,
} from "@/components/ui";
import type { ApiClient } from "@/lib/api/client";
import { describeApiError, type ApiFailure } from "@/lib/api/describeApiError";
import type { ApiAgentVault } from "@/lib/api/types";
import { formatUtc } from "@/lib/format";
import {
  AGENT_STATUS_COPY,
  formatVaultAmount,
  usedTodayPercent,
} from "./agentVault";

/**
 * The agent's on-chain spend vault next to its budget. Advisory: a payment the budget allows can
 * still fail on chain if this vault cannot cover it, and this card says why before you settle.
 */
export function AgentVaultCard({
  api,
  agentId,
}: {
  api: ApiClient;
  agentId: string;
}) {
  const [vault, setVault] = useState<ApiAgentVault | null>(null);
  const [failure, setFailure] = useState<ApiFailure | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const next = await api.getAgentVault(agentId);
        if (cancelled) return;
        setVault(next);
        setFailure(null);
      } catch (err) {
        if (cancelled) return;
        setFailure(
          describeApiError(err, {
            mode: "loading",
            subject: "the agent's vault",
          }),
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, agentId, reloadKey]);

  function refresh() {
    setLoading(true);
    setReloadKey((n) => n + 1);
  }

  // Off-chain deployments have no vault: say nothing rather than show an empty card.
  if (vault?.availability === "not_configured") return null;

  return (
    <Card className="space-y-4">
      <SectionHeading
        title="On-chain vault"
        hint="The USDC this agent can actually pay with. The vault enforces its own balance and daily limit, even when the budget allows a payment."
        action={
          <Button variant="secondary" onClick={refresh} disabled={loading}>
            {loading ? "Checking…" : "Refresh"}
          </Button>
        }
      />

      {failure ? <Notice tone={failure.tone}>{failure.text}</Notice> : null}

      {vault?.availability === "unreachable" ? (
        <Notice tone="warning">
          The vault could not be read from the chain right now
          {vault.detail ? `: ${vault.detail}` : "."}
        </Notice>
      ) : null}

      {vault && vault.availability === "ok" ? (
        <>
          {vault.issues.length > 0 ? (
            <ul className="space-y-3">
              {vault.issues.map((issue) => (
                <li
                  key={`${issue.code}-${issue.asset ?? "all"}`}
                  className="flex gap-3"
                >
                  <span className="mt-0.5 shrink-0">
                    <StatusBadge
                      tone={
                        issue.severity === "critical" ? "danger" : "warning"
                      }
                    >
                      {issue.severity === "critical"
                        ? "Blocks payments"
                        : "Check"}
                    </StatusBadge>
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">
                      {issue.title}
                    </p>
                    <p className="mt-0.5 text-sm leading-relaxed text-brand-muted">
                      {issue.action}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Notice tone="success">
              The vault can cover payments up to the amounts below.
            </Notice>
          )}

          {vault.assets.map((asset) => (
            <div key={asset.symbol} className="space-y-3">
              <Meter
                label={`${asset.symbol} spent today on chain`}
                used={usedTodayPercent(asset)}
                limit={100}
                valueText={`${formatVaultAmount(asset.spentTodayBaseUnits, asset.symbol)} of ${formatVaultAmount(asset.dailyLimitBaseUnits, asset.symbol)}`}
              />
              <Facts
                columns={3}
                items={[
                  {
                    label: "Balance",
                    value: formatVaultAmount(
                      asset.balanceBaseUnits,
                      asset.symbol,
                    ),
                  },
                  {
                    label: "Left today",
                    value: formatVaultAmount(
                      asset.remainingTodayBaseUnits,
                      asset.symbol,
                    ),
                  },
                  {
                    label: "One payment can move",
                    value: formatVaultAmount(
                      asset.spendableNowBaseUnits,
                      asset.symbol,
                    ),
                  },
                  ...(vault.policy
                    ? [
                        {
                          label: `Budget v${vault.policy.version}, per day`,
                          value: formatVaultAmount(
                            vault.policy.dailyBudgetBaseUnits,
                            asset.symbol,
                          ),
                        },
                        {
                          label: "Budget, per payment",
                          value: formatVaultAmount(
                            vault.policy.perTransactionMaxBaseUnits,
                            asset.symbol,
                          ),
                        },
                      ]
                    : []),
                  ...(vault.autoFundCapBaseUnits
                    ? [
                        {
                          label: "Auto top-up up to",
                          value: formatVaultAmount(
                            vault.autoFundCapBaseUnits,
                            asset.symbol,
                          ),
                        },
                      ]
                    : []),
                ]}
              />
            </div>
          ))}

          <p className="text-xs text-brand-muted">
            {vault.vault
              ? `On chain: ${AGENT_STATUS_COPY[vault.vault.agentStatus]}. `
              : ""}
            {vault.dailyResetAt
              ? `The daily limit resets ${formatUtc(vault.dailyResetAt)}. `
              : ""}
            Checked {formatUtc(vault.checkedAt)}.
          </p>
        </>
      ) : null}
    </Card>
  );
}
