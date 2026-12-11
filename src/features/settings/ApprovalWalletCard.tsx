"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Notice, StatusBadge } from "@/components/ui";
import { ApiClient, ApiClientError } from "@/lib/api/client";
import {
  getEthereumProvider,
  personalSign,
  requestAccounts,
} from "@/lib/wallet/eip1193";

type ApproverStatus = "none" | "pending" | "active" | "failed";

type LinkedWallet = {
  address: string;
  approverStatus: ApproverStatus;
};

type MeResponse = {
  wallet?: LinkedWallet | null;
};

type ChallengeResponse = {
  nonce: string;
  message: string;
  expiresAt: string;
};

const STATUS_BADGE: Record<
  ApproverStatus,
  { label: string; tone: "neutral" | "warn" | "ok" | "danger" }
> = {
  none: { label: "Not synced", tone: "neutral" },
  pending: { label: "Syncing on chain", tone: "warn" },
  active: { label: "Active approver", tone: "ok" },
  failed: { label: "Sync failed", tone: "danger" },
};

export function ApprovalWalletCard({ workspaceId }: { workspaceId: string }) {
  const api = useMemo(() => new ApiClient({ workspaceId }), [workspaceId]);
  const live = api.isConfigured();

  const [wallet, setWallet] = useState<LinkedWallet | null>(null);
  const [loading, setLoading] = useState(live);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const loadWallet = useCallback(async () => {
    if (!live) return;
    setLoading(true);
    setError(null);
    try {
      const me = await api.request<MeResponse>("GET", "/v1/me");
      setWallet(me.wallet ?? null);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Could not load your linked approval wallet.",
      );
    } finally {
      setLoading(false);
    }
  }, [api, live]);

  useEffect(() => {
    if (!live) return;
    let cancelled = false;
    (async () => {
      try {
        const me = await api.request<MeResponse>("GET", "/v1/me");
        if (!cancelled) {
          setWallet(me.wallet ?? null);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : "Could not load your linked approval wallet.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, live]);

  async function handleLink() {
    setError(null);
    setInfo(null);
    const provider = getEthereumProvider();
    if (!provider) {
      setError(
        "No browser wallet detected. Install MetaMask to link an approval wallet.",
      );
      return;
    }

    setBusy(true);
    try {
      const [address] = await requestAccounts(provider);
      const challenge = await api.request<ChallengeResponse>(
        "POST",
        "/v1/me/wallet/challenge",
        { address },
      );
      const signature = await personalSign(
        provider,
        challenge.message,
        address,
      );
      const linked = await api.request<LinkedWallet>("POST", "/v1/me/wallet", {
        signature,
        nonce: challenge.nonce,
      });
      setWallet(linked);
      setInfo(
        "Wallet linked. On-chain approver registration will sync shortly.",
      );
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to link wallet.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleUnlink() {
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      await api.request("DELETE", "/v1/me/wallet");
      setWallet(null);
      setInfo("Approval wallet unlinked.");
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Could not unlink wallet.",
      );
    } finally {
      setBusy(false);
    }
  }

  const badge = wallet ? STATUS_BADGE[wallet.approverStatus] : STATUS_BADGE.none;

  return (
    <section
      aria-labelledby="approval-wallet-title"
      className="glass rounded-2xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-[68ch]">
          <h2
            id="approval-wallet-title"
            className="font-display text-lg font-semibold tracking-tight text-balance"
          >
            Approval wallet
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-brand-muted">
            Link your MetaMask wallet to sign EIP-712 approvals for REVIEW
            payments. Aegora never sees or stores your private key.
          </p>
        </div>
        <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
      </div>

      {!live ? (
        <p className="mt-4 text-sm text-brand-muted">
          Connect a live Aegora backend API to link an approval wallet.
        </p>
      ) : loading ? (
        <p className="mt-4 text-sm text-brand-muted">
          Loading wallet status…
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          {wallet ? (
            <div className="rounded-xl border border-line bg-surface/60 p-4">
              <div className="text-xs font-medium uppercase tracking-wide text-brand-muted">
                Linked address
              </div>
              <div className="mt-1 break-all font-mono text-sm text-ink">
                {wallet.address}
              </div>
              {wallet.approverStatus === "pending" && (
                <p className="mt-2 text-xs text-brand-muted">
                  Registering this wallet as a workspace approver on chain.
                  Refresh in a moment.
                </p>
              )}
              {wallet.approverStatus === "failed" && (
                <p className="mt-2 text-xs text-danger-ink">
                  On-chain approver registration failed. Check chain-sync jobs
                  or retry linking.
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm text-brand-muted">
              No approval wallet linked yet.
            </p>
          )}

          {error && <Notice tone="danger">{error}</Notice>}
          {info && <Notice tone="ok">{info}</Notice>}

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              onClick={() => void handleLink()}
              disabled={busy}
            >
              {busy
                ? "Waiting for wallet…"
                : wallet
                  ? "Replace wallet"
                  : "Connect MetaMask"}
            </Button>
            {wallet && (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => void loadWallet()}
                  disabled={busy}
                >
                  Refresh status
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  onClick={() => void handleUnlink()}
                  disabled={busy}
                >
                  Unlink
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
