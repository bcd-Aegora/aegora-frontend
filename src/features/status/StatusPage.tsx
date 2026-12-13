"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Button,
  ButtonLink,
  Card,
  Facts,
  Notice,
  PageHeader,
  PermissionDenied,
  SectionHeading,
  StatusBadge,
  type StatusTone,
} from "@/components/ui";
import { ApiClient } from "@/lib/api/client";
import { describeApiError, type ApiFailure } from "@/lib/api/describeApiError";
import type { ApiOpsStatus } from "@/lib/api/types";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import { formatUtc, shortHash } from "@/lib/format";
import {
  OVERALL_COPY,
  REFRESH_MS,
  WALLET_ROLE_COPY,
  chainSummary,
  explorerAddressUrl,
  formatEth,
  formatUsdc,
  settledRate,
} from "./opsStatusView";

const DEPENDENCY_TONE: Record<string, StatusTone> = {
  ok: "success",
  down: "danger",
  skipped: "neutral",
};

export function StatusPage({
  workspaceId,
  role,
}: {
  workspaceId: string;
  role: SessionRole;
}) {
  const api = useMemo(() => new ApiClient({ workspaceId }), [workspaceId]);
  const allowed = can(role, WorkspacePermissions.CHAIN_SYNC_MANAGE);
  const live = api.isConfigured();

  const [status, setStatus] = useState<ApiOpsStatus | null>(null);
  const [failure, setFailure] = useState<ApiFailure | null>(null);
  const [loading, setLoading] = useState(allowed && live);

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!allowed || !live) return;
    let cancelled = false;
    (async () => {
      try {
        const next = await api.getOpsStatus();
        if (cancelled) return;
        setStatus(next);
        setFailure(null);
      } catch (err) {
        if (cancelled) return;
        setFailure(
          describeApiError(err, { mode: "loading", subject: "system status" }),
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, allowed, live, reloadKey]);

  useEffect(() => {
    if (!allowed || !live) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        setReloadKey((n) => n + 1);
      }
    }, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [allowed, live]);

  function refresh() {
    setLoading(true);
    setReloadKey((n) => n + 1);
  }

  if (!allowed) {
    return (
      <PermissionDenied title="System status is for owners and admins">
        It shows the backend&apos;s wallet balances and on-chain sync, which
        only owners and admins manage.
      </PermissionDenied>
    );
  }

  const overall = status ? OVERALL_COPY[status.overall] : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="System status"
        description="Whether payments can settle right now, and what to fix first if they can't. Refreshes every 30 seconds."
        actions={
          <Button
            variant="secondary"
            onClick={refresh}
            disabled={loading || !live}
          >
            {loading ? "Checking…" : "Check now"}
          </Button>
        }
      />

      {!live ? (
        <Notice tone="neutral">
          Connect the API to see live system status.
        </Notice>
      ) : null}
      {failure ? <Notice tone={failure.tone}>{failure.text}</Notice> : null}

      {status && overall ? (
        <>
          <Card
            tone={
              status.overall === "ok"
                ? "featured"
                : status.overall === "critical"
                  ? "danger"
                  : "attention"
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <StatusBadge tone={overall.tone}>{overall.label}</StatusBadge>
                <p className="mt-2 text-sm leading-relaxed text-brand-muted">
                  {overall.summary}
                </p>
              </div>
              <p className="text-xs text-brand-muted">
                Checked {formatUtc(status.checkedAt)}
              </p>
            </div>
            {status.issues.length > 0 ? (
              <ol className="mt-4 space-y-3">
                {status.issues.map((issue) => (
                  <li key={issue.code + issue.title} className="flex gap-3">
                    <span className="mt-0.5 shrink-0">
                      <StatusBadge
                        tone={
                          issue.severity === "critical" ? "danger" : "warning"
                        }
                      >
                        {issue.severity === "critical" ? "Critical" : "Warning"}
                      </StatusBadge>
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">
                        {issue.title}
                      </p>
                      <p className="mt-0.5 text-sm leading-relaxed break-words text-brand-muted">
                        {issue.action}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            ) : null}
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <SectionHeading
                title="Services"
                hint="The database and queue must be up to record decisions."
              />
              <ul className="mt-4 space-y-2">
                {status.dependencies.map((dep) => (
                  <li
                    key={dep.name}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="min-w-0 break-words">
                      <span className="font-semibold text-ink">{dep.name}</span>
                      {dep.detail ? (
                        <span className="text-brand-muted">
                          {" "}
                          · {dep.detail}
                        </span>
                      ) : null}
                    </span>
                    <StatusBadge
                      tone={DEPENDENCY_TONE[dep.status] ?? "neutral"}
                    >
                      {dep.status}
                    </StatusBadge>
                  </li>
                ))}
              </ul>
              <ChainLine chain={status.chain} />
            </Card>

            <Card>
              <SectionHeading
                title={`Payments, last ${status.payments.windowHours}h`}
                action={
                  <ButtonLink href="/transactions" variant="link">
                    Open Payments
                  </ButtonLink>
                }
              />
              <div className="mt-4">
                <Facts
                  columns={3}
                  items={[
                    {
                      label: "Settled",
                      value: status.payments.byStatus.SETTLED,
                    },
                    { label: "Failed", value: status.payments.byStatus.FAILED },
                    {
                      label: "In flight",
                      value:
                        status.payments.byStatus.SUBMITTED +
                        status.payments.byStatus.CREATED,
                    },
                    {
                      label: "Success rate",
                      value: (() => {
                        const rate = settledRate(status.payments.byStatus);
                        return rate === null ? "—" : `${rate}%`;
                      })(),
                    },
                    {
                      label: "Unknown outcome",
                      value: status.payments.uncertain.length,
                    },
                    {
                      label: "Stuck over 5 min",
                      value: status.payments.stuckSubmitted ?? "—",
                    },
                  ]}
                />
              </div>
              {status.payments.uncertain.length > 0 ? (
                <div className="mt-4">
                  <Notice tone="danger">
                    These payments may or may not have moved money. Do not pay
                    them again: reconcile each against the chain from Payments.
                  </Notice>
                  <ul className="mt-3 space-y-1.5 text-sm">
                    {status.payments.uncertain.map((p) => (
                      <li
                        key={p.id}
                        className="flex flex-wrap justify-between gap-2"
                      >
                        <span className="font-mono text-xs">
                          {shortHash(p.paymentRequestId)}
                        </span>
                        <span className="tabular-nums">
                          {p.asset === "USDC"
                            ? formatUsdc(p.amountBaseUnits)
                            : `${p.amountBaseUnits} ${p.asset}`}
                        </span>
                        <span className="text-brand-muted">
                          {formatUtc(p.createdAt)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </Card>
          </div>

          <Card>
            <SectionHeading
              title="Backend wallets"
              hint="These pay gas for every on-chain step; the Fund Manager also funds agent vaults. Only public addresses are shown."
            />
            {status.chain.wallets.length === 0 ? (
              <p className="mt-4 text-sm text-brand-muted">
                {status.chain.configured && status.chain.reachable
                  ? "No backend signing wallets are configured."
                  : "Wallet balances appear once the RPC is reachable."}
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-ink/5">
                {status.chain.wallets.map((wallet) => {
                  const copy = WALLET_ROLE_COPY[wallet.role];
                  const url = explorerAddressUrl(
                    status.chain.chainId,
                    wallet.address,
                  );
                  return (
                    <li
                      key={wallet.role}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink">
                          {copy.label}
                        </p>
                        <p className="text-xs text-brand-muted">{copy.does}</p>
                        <p className="mt-0.5 font-mono text-xs break-all">
                          {url ? (
                            <a
                              href={url}
                              target="_blank"
                              rel="noreferrer"
                              className="underline-offset-2 hover:underline"
                            >
                              {wallet.address}
                            </a>
                          ) : (
                            wallet.address
                          )}
                        </p>
                      </div>
                      <div className="text-right text-sm tabular-nums">
                        <p>{formatEth(wallet.nativeWei)}</p>
                        {wallet.usdcBaseUnits !== null ? (
                          <p>{formatUsdc(wallet.usdcBaseUnits)}</p>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            {status.chain.autoFundCapBaseUnits ? (
              <p className="mt-3 text-xs text-brand-muted">
                Each agent vault is topped up to at most{" "}
                {formatUsdc(status.chain.autoFundCapBaseUnits)}.
              </p>
            ) : null}
          </Card>

          {status.webhooks ? (
            <Card>
              <SectionHeading
                title={`Webhook deliveries, last ${status.payments.windowHours}h`}
                action={
                  <ButtonLink href="/developers" variant="link">
                    Open Developers
                  </ButtonLink>
                }
              />
              <div className="mt-4">
                <Facts
                  columns={3}
                  items={[
                    { label: "Retrying", value: status.webhooks.retrying },
                    { label: "Gave up", value: status.webhooks.failed },
                  ]}
                />
              </div>
            </Card>
          ) : null}

          <Card>
            <SectionHeading
              title="On-chain sync"
              hint="Agent, policy and provider changes are written to the on-chain Registry by a background worker."
            />
            <div className="mt-4">
              <Facts
                columns={3}
                items={[
                  { label: "Waiting", value: status.chainSync.pending },
                  { label: "Running", value: status.chainSync.processing },
                  { label: "Failed", value: status.chainSync.failed },
                  { label: "Stuck over 5 min", value: status.chainSync.stuck },
                  {
                    label: "Oldest open job",
                    value: status.chainSync.oldestOpenCreatedAt
                      ? formatUtc(status.chainSync.oldestOpenCreatedAt)
                      : "—",
                  },
                ]}
              />
            </div>
          </Card>
        </>
      ) : live && !failure ? (
        <Card tone="muted">
          <p className="text-sm text-brand-muted">Checking the system…</p>
        </Card>
      ) : null}
    </div>
  );
}

function ChainLine({ chain }: { chain: ApiOpsStatus["chain"] }) {
  const summary = chainSummary(chain);
  return (
    <div className="mt-4 flex items-start justify-between gap-3 border-t border-ink/5 pt-4 text-sm">
      <span className="min-w-0">
        <span className="font-semibold text-ink">Blockchain</span>
        <span className="block break-words text-brand-muted">
          {summary.detail}
        </span>
      </span>
      <StatusBadge tone={summary.tone}>{summary.label}</StatusBadge>
    </div>
  );
}
