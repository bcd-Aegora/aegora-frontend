"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Button,
  Card,
  EmptyState,
  Notice,
  PageHeader,
  SectionHeading,
  StatusBadge,
  Term,
  type StatusTone,
} from "@/components/ui";
import { ApiClient } from "@/lib/api/client";
import { describeApiError, type ApiFailure } from "@/lib/api/describeApiError";
import type { ApiReceipt } from "@/lib/api/types";
import { REASON_COPY } from "@/lib/domain/decision";
import { formatUtc, shortHash } from "@/lib/format";
import {
  EVIDENCE_ANCHORS,
  RISK_EVENTS,
  type EvidenceAnchor,
  type RiskSeverity,
} from "./mockTrust";

const SEVERITY_TONE: Record<RiskSeverity, StatusTone> = {
  info: "neutral",
  warning: "warning",
  critical: "danger",
};
const SEVERITY_LABEL: Record<RiskSeverity, string> = {
  info: "Info",
  warning: "Warning",
  critical: "Critical",
};

const SEVERITY_AVATAR: Record<RiskSeverity, string> = {
  info: "bg-brand-ice text-brand-indigo",
  warning: "bg-warn-soft text-warn-ink",
  critical: "bg-bad-soft text-bad-ink",
};
const SEVERITY_GLYPH: Record<RiskSeverity, string> = { info: "i", warning: "!", critical: "✕" };

const SEVERITY_RAIL: Record<RiskSeverity, string> = {
  info: "bg-brand-periwinkle",
  warning: "bg-warn",
  critical: "bg-bad",
};

function RiskPulse({ count }: { count: number }) {
  const order: RiskSeverity[] = ["critical", "warning", "info"];
  const counts = Object.fromEntries(
    order.map((s) => [s, RISK_EVENTS.filter((e) => e.severity === s).length]),
  ) as Record<RiskSeverity, number>;
  if (count === 0) return null;
  return (
    <section aria-label="Risk summary" className="glass space-y-5 rounded-[1.35rem] p-5 sm:p-6">
      <div>
        <p className="text-sm text-brand-muted">Risk events recorded</p>
        <p className="mt-1 font-display text-3xl font-bold tracking-tight text-brand-indigo tabular-nums sm:text-4xl">
          {count}
        </p>
      </div>
      <div
        role="img"
        aria-label={order.map((s) => `${counts[s]} ${SEVERITY_LABEL[s].toLowerCase()}`).join(", ")}
        className="reveal-x flex h-2.5 gap-1 overflow-hidden rounded-full bg-brand-ice"
      >
        {order.filter((s) => counts[s] > 0).map((s) => (
          <div key={s} className={SEVERITY_RAIL[s]} style={{ flexGrow: counts[s], flexBasis: 0 }} />
        ))}
      </div>
      <dl className="grid gap-4 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-ink/5">
        {order.map((s) => (
          <div key={s} className="sm:px-5 sm:first:pl-0">
            <dt className="flex items-center gap-2 text-sm text-brand-muted">
              <span aria-hidden="true" className={`h-2 w-2 rounded-full ${SEVERITY_RAIL[s]}`} />
              {SEVERITY_LABEL[s]}
            </dt>
            <dd className="mt-1 font-display text-2xl font-bold tracking-tight text-brand-indigo tabular-nums">{counts[s]}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function mapReceiptsToAnchors(receipts: readonly ApiReceipt[]): EvidenceAnchor[] {
  return receipts
    .filter((r) => r.anchorStatus === "ANCHORED" && r.anchorReference)
    .map((r) => ({
      id: r.id,
      kind: "Receipt anchor" as const,
      subject: r.paymentRequestId,
      hash: r.receiptHash,
      chainTx: r.anchorReference!,
      network: r.network,
      anchoredAt: r.anchoredAt ?? r.createdAt,
    }));
}

export function TrustPage({ workspaceId = "ws_demo" }: { workspaceId?: string }) {
  const api = useMemo(() => new ApiClient({ workspaceId }), [workspaceId]);
  const live = api.isConfigured();

  const [anchors, setAnchors] = useState<EvidenceAnchor[]>(
    live ? [] : [...EVIDENCE_ANCHORS],
  );
  const [loading, setLoading] = useState(live);
  const [loadFailure, setLoadFailure] = useState<ApiFailure | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    // Demo mode keeps the anchors it started with (see useState above).
    if (!live) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        await api.bootstrapDemo();
        const receipts = await api.listReceipts();
        if (!cancelled) {
          setAnchors(mapReceiptsToAnchors(receipts));
          setLoadFailure(null);
        }
      } catch (error) {
        if (!cancelled) {
          setLoadFailure(
            describeApiError(error, { mode: "loading", subject: "audit evidence" }),
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, live, reloadKey]);

  return (
    <section className="premium-scope space-y-8">
      <PageHeader
        title="Audit"
        description={<>What the risk rules caught and the evidence kept for later (<Term id="anchored" /> records).</>}
        next="Look at Critical events first. Each links to the request that caused it."
        eyebrow={
          <StatusBadge tone={live ? "success" : "neutral"}>
            {live ? "Live receipts · illustrative risk feed" : "Illustrative demo data"}
          </StatusBadge>
        }
      />

      {loadFailure ? (
        <Notice tone={loadFailure.tone}>
          {loadFailure.text}{" "}
          {loadFailure.retryable ? (
            <Button variant="secondary" onClick={() => setReloadKey((n) => n + 1)}>
              Retry
            </Button>
          ) : null}
        </Notice>
      ) : null}

      <div className="space-y-3">
        <SectionHeading
          title="Risk events"
          hint="Deterministic rules: duplicates, velocity, failures, unusual amounts and incidents."
          action={
            <Link href="/transactions" className="text-sm font-semibold text-brand-indigo underline underline-offset-2">
              Open transactions
            </Link>
          }
        />
        {live ? (
          <Notice tone="warning">
            Risk-event feed is still illustrative. Receipt anchors below come from the live API.
          </Notice>
        ) : null}
        <RiskPulse count={RISK_EVENTS.length} />
        {RISK_EVENTS.length === 0 ? (
          <EmptyState title="No risk events" description="Nothing unusual has been caught. Duplicates, bursts and odd amounts will be listed here." />
        ) : (
        <ul className="grid gap-3.5">
          {RISK_EVENTS.map((event) => (
            <li key={event.id}>
              <Card className="flex gap-4 !rounded-[1.4rem] !p-5">
                <span
                  aria-hidden="true"
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold ${SEVERITY_AVATAR[event.severity]}`}
                >
                  {SEVERITY_GLYPH[event.severity]}
                </span>
                <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone={SEVERITY_TONE[event.severity]}>{SEVERITY_LABEL[event.severity]}</StatusBadge>
                  <span className="text-sm font-semibold">{event.kind}</span>
                  <span className="text-xs text-brand-muted">
                    {event.agentName} · {formatUtc(event.occurredAt)}
                  </span>
                </div>
                <p className="mt-1.5 text-sm">{event.summary}</p>
                {event.reasonCode ? (
                  <p className="mt-1 text-xs text-brand-muted">
                    <code className="font-mono">{event.reasonCode}</code> · {REASON_COPY[event.reasonCode]}
                  </p>
                ) : null}
                {event.transactionId ? (
                  <p className="mt-1.5 text-xs">
                    <Link
                      href={`/transactions?tx=${event.transactionId}`}
                      className="font-semibold text-brand-indigo underline underline-offset-2"
                    >
                      Open request {event.transactionId}
                    </Link>
                  </p>
                ) : null}
                </div>
              </Card>
            </li>
          ))}
        </ul>
        )}
      </div>

      <div className="space-y-3">
        <SectionHeading
          title="On-chain evidence"
          hint={
            live
              ? "Receipt hashes from settle. inprocess: marks are local, not chain transactions."
              : "Compact hashes anchored on Base Sepolia. Sensitive payloads stay off-chain."
          }
        />
        <Notice>
          An anchored hash shows that a record existed and has not been changed since it was anchored.
          It is not proof that a payment settled, and it does not by itself stop a wallet from
          spending, so enforcement stays with Aegora&apos;s payment path.
        </Notice>
        {loading ? (
          <EmptyState title="Loading evidence" description="Fetching settlement receipts." />
        ) : anchors.length === 0 ? (
          <EmptyState
            title="No receipt evidence yet"
            description="Settle an ALLOW (or approved REVIEW) payment to create a receipt hash."
          />
        ) : (
        <ul className="grid gap-3.5">
          {anchors.map((anchor) => (
            <li key={anchor.id}>
              <Card className="!rounded-[1.4rem] !p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold">
                    {anchor.kind} <span className="font-normal text-brand-muted">· {anchor.subject}</span>
                  </p>
                  <span className="text-xs text-brand-muted">{formatUtc(anchor.anchoredAt)}</span>
                </div>
                <p className="mt-1.5 text-xs text-brand-muted">
                  Hash <code className="font-mono">{shortHash(anchor.hash)}</code> · anchor{" "}
                  <code className="font-mono">{shortHash(anchor.chainTx)}</code> · {anchor.network}
                </p>
                {live ? (
                  <p className="mt-1.5 text-xs">
                    <Link
                      href={`/transactions`}
                      className="font-semibold text-brand-indigo underline underline-offset-2"
                    >
                      Open payments ledger
                    </Link>
                  </p>
                ) : null}
              </Card>
            </li>
          ))}
        </ul>
        )}
      </div>
    </section>
  );
}
