"use client";

import { useMemo, useState } from "react";
import { Button, Field, Notice, StatusBadge } from "@/components/ui";
import { ApiClient, ApiClientError } from "@/lib/api/client";
import type { ApiPolicyRules } from "@/lib/api/types";
import { mergeDisplayIntoApiRules } from "./mapApiPolicy";
import type { Draft } from "./policyDraft";

const USDC_DECIMALS = 6;

function decimalToBaseUnits(value: string): string | null {
  const trimmed = value.trim();
  if (!/^\d+(\.\d{1,6})?$/.test(trimmed)) return null;
  const [whole, frac = ""] = trimmed.split(".");
  const padded = (frac + "0".repeat(USDC_DECIMALS)).slice(0, USDC_DECIMALS);
  return BigInt(whole + padded).toString();
}

export function DryRunSimulator({
  workspaceId,
  basedOn,
  draft,
  asset,
}: {
  workspaceId: string;
  basedOn: ApiPolicyRules;
  draft: Draft;
  asset: string;
}) {
  const api = useMemo(() => new ApiClient({ workspaceId }), [workspaceId]);
  const [sampleAmount, setSampleAmount] = useState("25.00");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    decision: "ALLOW" | "REVIEW" | "BLOCK";
    reasonCodes: string[];
  } | null>(null);

  async function runSimulation() {
    const amountBaseUnits = decimalToBaseUnits(sampleAmount);
    if (!amountBaseUnits || amountBaseUnits === "0") {
      setError("Enter a sample amount above 0, e.g. 25.00.");
      setResult(null);
      return;
    }

    const rules = mergeDisplayIntoApiRules(basedOn, draft);
    setBusy(true);
    setError(null);
    try {
      const response = await api.simulatePolicy({
        rules,
        request: {
          amountBaseUnits,
          asset: rules.allowedAssets[0] ?? asset,
          network: rules.allowedNetworks[0] ?? "eip155:84532",
          providerId: rules.providerAllowlist?.[0] ?? "prov_sim",
          category: rules.allowedCategories?.[0] ?? null,
        },
        providerVerified: true,
      });
      setResult({ decision: response.decision, reasonCodes: response.reasonCodes });
    } catch (err) {
      const text =
        err instanceof ApiClientError || err instanceof Error
          ? err.message
          : "Simulation failed.";
      setError(text);
      setResult(null);
    } finally {
      setBusy(false);
    }
  }

  const tone =
    result?.decision === "ALLOW"
      ? "success"
      : result?.decision === "REVIEW"
        ? "warning"
        : "danger";

  return (
    <div className="space-y-3 rounded-xl border border-ink/10 bg-brand-pearl/60 p-3.5">
      <div>
        <p className="text-xs font-semibold tracking-wide text-brand-muted uppercase">
          Test draft rules (dry-run)
        </p>
        <p className="mt-1 text-xs text-brand-muted">
          Check how these draft limits evaluate a sample payment before publishing. Nothing is saved or reserved.
        </p>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[10rem] flex-1">
          <Field
            appearance="outlined"
            label={`Sample amount (${asset})`}
            name="dryRunAmount"
            type="text"
            inputMode="decimal"
            value={sampleAmount}
            onChange={(event) => setSampleAmount(event.target.value)}
            readOnly={busy}
          />
        </div>
        <Button type="button" variant="secondary" disabled={busy} onClick={() => void runSimulation()}>
          {busy ? "Testing…" : "Test draft rules"}
        </Button>
      </div>
      {error ? <Notice tone="danger">{error}</Notice> : null}
      {result ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <StatusBadge tone={tone}>{result.decision}</StatusBadge>
          <span className="text-xs text-brand-muted">
            {result.reasonCodes.length > 0
              ? result.reasonCodes.join(", ")
              : "Within draft policy limits"}
          </span>
        </div>
      ) : null}
    </div>
  );
}
