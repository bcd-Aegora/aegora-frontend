"use client";

import Link from "@/components/ui/HardLink";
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
import { useIncidentsSnapshot } from "@/features/incidents/incidentsStore";
import { mapApiTransactions } from "@/features/transactions/mapTransactions";
import { forgetLegacyDemoModes } from "@/features/dashboard/legacyDemoMode";
import { TestPaymentLink } from "@/features/dashboard/TestPaymentLink";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import type { Transaction } from "@/features/transactions/types";
import { ApiClient } from "@/lib/api/client";
import { describeApiError, type ApiFailure } from "@/lib/api/describeApiError";
import type { ApiReceipt } from "@/lib/api/types";
import { REASON_COPY } from "@/lib/domain/decision";
import { formatUtc, shortHash } from "@/lib/format";
import {
  EVIDENCE_ANCHORS,
  RISK_EVENTS,
  type EvidenceAnchor,
  type RiskEvent,
  type RiskSeverity,
} from "./mockTrust";
import { AuditIncidents } from "./AuditIncidentsSection";
import { activeIncidentRows } from "./auditIncidents";
import { mapPolicyChanges, type PolicyFetchResult } from "./policyChanges";
import { PolicyChangesSection } from "./PolicyChangesSection";
import { unanchoredCount } from "./receiptBatch";
import { ReceiptBatchCard } from "./ReceiptBatchCard";
import { riskEventsFromLedger } from "./riskFromLedger";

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

function RiskPulse({ events }: { events: readonly RiskEvent[] }) {
  const order: RiskSeverity[] = ["critical", "warning", "info"];
  const counts = Object.fromEntries(
    order.map((s) => [s, events.filter((e) => e.severity === s).length]),
  ) as Record<RiskSeverity, number>;
  if (events.length === 0) return null;
  return (
    <section aria-label="Risk summary" className="glass space-y-5 rounded-[1.35rem] p-5 sm:p-6">
      <div>
        <p className="text-sm text-brand-muted">Risk events recorded</p>
        <p className="mt-1 font-display text-3xl font-bold tracking-tight text-brand-indigo tabular-nums sm:text-4xl">
          {events.length}
        </p>
      </div>
      <div
        role="img"
        aria-label={order.map((s) => `${counts[s]} ${SEVERITY_LABEL[s].toLowerCase()}`).join(", ")}
        className="reveal-x flex h-2.5 gap-1 overflow-hidden rounded-full bg-brand-ice"
      >
        {order
          .filter((s) => counts[s] > 0)
          .map((s) => (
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
            <dd className="mt-1 font-display text-2xl font-bold tracking-tight text-brand-indigo tabular-nums">
              {counts[s]}
            </dd>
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

export function TrustPage({
  workspaceId = "ws_demo",
  role = "owner",
}: {
  workspaceId?: string;
  role?: SessionRole;
}) {
  const api = useMemo(() => new ApiClient({ workspaceId }), [workspaceId]);
  const configured = api.isConfigured();
  // Sample data only when no API is configured. A live workspace always shows its real records.
  const live = configured;
  useEffect(() => {
    forgetLegacyDemoModes(workspaceId);
  }, [workspaceId]);
  const { incidents, load: incidentLoad } = useIncidentsSnapshot();

  const [anchors, setAnchors] = useState<EvidenceAnchor[]>(
    configured ? [] : [...EVIDENCE_ANCHORS],
  );
  const [unanchored, setUnanchored] = useState(0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [agents, setAgents] = useState<{ id: string; name: string }[]>([]);
  const [policyResults, setPolicyResults] = useState<PolicyFetchResult[]>([]);
  const [policiesLoading, setPoliciesLoading] = useState(configured);
  const [loading, setLoading] = useState(configured);
  const [loadFailure, setLoadFailure] = useState<ApiFailure | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (!live) {
      queueMicrotask(() => {
        if (cancelled) return;
        setAnchors([...EVIDENCE_ANCHORS]);
        setTransactions([]);
        setAgents([]);
        setPolicyResults([]);
        setLoadFailure(null);
        setPoliciesLoading(false);
        setLoading(false);
      });
      return () => { cancelled = true; };
    }
    (async () => {
      setLoading(true);
      setPoliciesLoading(true);
      try {
        await api.bootstrapDemo();
        const [apiAgents, providers, services, txs, receipts] = await Promise.all([
          api.listAgents(),
          api.listProviders(),
          api.listServices(),
          api.listTransactions(),
          api.listReceipts(),
        ]);
        if (!cancelled) {
          const mapped: Transaction[] = mapApiTransactions({
            rows: txs,
            agents: apiAgents,
            services,
            providers,
            receipts,
          });
          const agentList = apiAgents.map((a) => ({ id: a.id, name: a.name }));
          setTransactions(mapped);
          setAgents(agentList);
          setAnchors(mapReceiptsToAnchors(receipts));
          setUnanchored(unanchoredCount(receipts));
          setLoadFailure(null);
        }
        const settled = await Promise.allSettled(apiAgents.map((a) => api.listPolicies(a.id)));
        if (!cancelled) {
          setPolicyResults(
            settled.map((r, i) =>
              r.status === "fulfilled"
                ? { agentId: apiAgents[i].id, policies: r.value }
                : { agentId: apiAgents[i].id, failed: true as const },
            ),
          );
          setPoliciesLoading(false);
        }
      } catch (error) {
        if (!cancelled) {
          setLoadFailure(
            describeApiError(error, { mode: "loading", subject: "audit evidence" }),
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setPoliciesLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, live, reloadKey]);

  const agentNames = useMemo(() => new Map(agents.map((a) => [a.id, a.name])), [agents]);
  const incidentRows = useMemo(() => activeIncidentRows(incidents, agentNames), [incidents, agentNames]);
  // incidents: [] is deliberate. Incidents have their own section, so this feed lists only blocked and held payments.
  const riskEvents = useMemo(
    () => (live ? riskEventsFromLedger({ transactions, incidents: [], agentNames }) : [...RISK_EVENTS]),
    [live, transactions, agentNames],
  );
  const policyChanges = useMemo(
    () => mapPolicyChanges({ agents, results: policyResults }),
    [agents, policyResults],
  );

  return (
    <section className="premium-scope space-y-8">
      <PageHeader
        title="Audit"
        description={
          <>
            What the risk rules caught and the evidence kept for later (<Term id="anchored" />{" "}
            records).
          </>
        }
        next="Start with Incidents, then check Blocked and held payments. Each links to the request behind it."
        eyebrow={
          <StatusBadge tone={live ? "success" : "neutral"}>
            {live ? "Live ledger · receipt anchors" : "Illustrative demo data"}
          </StatusBadge>
        }
      />

      {!live ? (
        <Notice tone="info">
          Illustrative audit records only. Risk events, policy evidence and blockchain hash references
          shown in this demo are fictional, not verified on-chain records.
        </Notice>
      ) : null}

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

      {live ? (
        <AuditIncidents rows={incidentRows} loadStatus={incidentLoad.status} />
      ) : (
        <div className="space-y-3">
          <SectionHeading title="Incidents" hint="Live emergency stops and freezes are not simulated." />
          <Notice tone="info">There are no simulated active incidents. Historical risk examples appear below.</Notice>
        </div>
      )}

      <div className="space-y-3">
        <SectionHeading
          title="Blocked and held payments"
          hint={
            live
              ? "Derived from blocked and held payments in the ledger until a dedicated risk feed exists."
              : "Deterministic rules: duplicates, velocity, failures, unusual amounts."
          }
          action={
            <Link
              href="/transactions"
              className="text-sm font-semibold text-brand-indigo underline underline-offset-2"
            >
              Open transactions
            </Link>
          }
        />
        <RiskPulse events={riskEvents} />
        {loading ? (
          <EmptyState title="Loading risk events…" description="Fetching the settlement ledger." />
        ) : loadFailure ? (
          <EmptyState title="Unavailable" description="This could not be loaded. Use Retry above." />
        ) : riskEvents.length === 0 ? (
          <EmptyState
            title="No risk events"
            description="Blocks, held payments and incidents appear here as they happen."
          />
        ) : (
          <ul className="grid gap-3.5">
            {riskEvents.map((event) => (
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
                      <StatusBadge tone={SEVERITY_TONE[event.severity]}>
                        {SEVERITY_LABEL[event.severity]}
                      </StatusBadge>
                      <span className="text-sm font-semibold">{event.kind}</span>
                      <span className="text-xs text-brand-muted">
                        {event.agentName} · {formatUtc(event.occurredAt)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm">{event.summary}</p>
                    {event.reasonCode ? (
                      <p className="mt-1 text-xs text-brand-muted">
                        <code className="font-mono">{event.reasonCode}</code> ·{" "}
                        {REASON_COPY[event.reasonCode]}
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

      <PolicyChangesSection
        changes={policyChanges}
        loading={policiesLoading}
        demo={!live}
        unavailable={loadFailure !== null}
      />

      <div className="space-y-3">
        <SectionHeading
          title="Receipt evidence"
          hint={
            live
              ? "Receipt hashes from settle. References starting with inprocess: are local marks; 0x… hashes are registry txs (e.g. local Hardhat rpc mode)."
              : "Illustrative hash records only. No on-chain anchoring is performed in demo mode."
          }
        />
        <Notice>
          {live
            ? "An anchored hash can provide evidence a record has not changed, but it is not proof that money settled and it does not stop wallet spending."
            : "These example hashes are fabricated for the presentation. They do not represent actual blockchain transactions or proof of settlement."}
        </Notice>
        {live && can(role, WorkspacePermissions.CHAIN_SYNC_MANAGE) ? (
          <ReceiptBatchCard
            workspaceId={workspaceId}
            unanchored={unanchored}
            onAnchored={() => setReloadKey((n) => n + 1)}
          />
        ) : null}
        {loading ? (
          <EmptyState title="Loading evidence" description="Fetching settlement receipts." />
        ) : loadFailure ? (
          <EmptyState title="Unavailable" description="This could not be loaded. Use Retry above." />
        ) : anchors.length === 0 ? (
          <EmptyState
            title="No receipt evidence yet"
            description="Each settled payment leaves a receipt you can check. Settle a test payment to create the first one."
            action={live ? <TestPaymentLink role={role} /> : undefined}
          />
        ) : (
          <ul className="grid gap-3.5">
            {anchors.map((anchor) => (
              <li key={anchor.id}>
                <Card className="!rounded-[1.4rem] !p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold">
                      {anchor.kind}{" "}
                      <span className="font-normal text-brand-muted">· {anchor.subject}</span>
                    </p>
                    <span className="text-xs text-brand-muted">{formatUtc(anchor.anchoredAt)}</span>
                  </div>
                  <p className="mt-1.5 text-xs text-brand-muted">
                    Hash <code className="font-mono">{shortHash(anchor.hash)}</code> ·{" "}
                    {anchor.chainTx.startsWith("inprocess:")
                      ? "local mark"
                      : "chain tx"}{" "}
                    <code className="font-mono">{shortHash(anchor.chainTx)}</code> · {anchor.network}
                  </p>
                  {live ? (
                    <p className="mt-1.5 text-xs">
                      <Link
                        href="/transactions"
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
