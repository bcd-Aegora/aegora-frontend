import Link from "next/link";
import { Card, Notice, PageHeader, SectionHeading, StatusBadge, Term, type StatusTone, EmptyState } from "@/components/ui";
import {
  HEALTH_LABEL,
  HEALTH_TONE,
  VERIFICATION_LABEL,
  VERIFICATION_TONE,
} from "@/features/providers/statusStyles";
import { PROVIDER_RELIABILITY } from "@/features/providers/mockProviders";
import { REASON_COPY } from "@/lib/domain/decision";
import { formatUtc, shortHash } from "@/lib/format";
import { EVIDENCE_ANCHORS, RISK_EVENTS, type RiskSeverity } from "./mockTrust";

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

/** One bar for "how serious were the recent events". Counts are printed, so colour is never alone. */
function RiskPulse() {
  const order: RiskSeverity[] = ["critical", "warning", "info"];
  const counts = Object.fromEntries(order.map((s) => [s, RISK_EVENTS.filter((e) => e.severity === s).length])) as Record<RiskSeverity, number>;
  if (RISK_EVENTS.length === 0) return null;
  return (
    <section aria-label="Risk summary" className="premium-hero space-y-6 rounded-[1.6rem] p-6 sm:p-8">
      <div>
        <p className="text-xs font-semibold tracking-[0.14em] text-white/70 uppercase">Risk events recorded</p>
        <p className="mt-2 font-display text-5xl font-bold tracking-tight text-white tabular-nums sm:text-6xl">
          {RISK_EVENTS.length}
        </p>
      </div>
      <div
        role="img"
        aria-label={order.map((s) => `${counts[s]} ${SEVERITY_LABEL[s].toLowerCase()}`).join(", ")}
        className="reveal-x flex h-3 gap-1 overflow-hidden rounded-full bg-white/15"
      >
        {order.filter((s) => counts[s] > 0).map((s) => (
          <div key={s} className={SEVERITY_RAIL[s]} style={{ flexGrow: counts[s], flexBasis: 0 }} />
        ))}
      </div>
      <dl className="grid gap-3 sm:grid-cols-3">
        {order.map((s) => (
          <div key={s} className="rounded-2xl bg-white/10 px-4 py-3.5">
            <dt className="flex items-center gap-2 text-xs font-semibold">
              <span aria-hidden="true" className={`h-2 w-2 rounded-full ${SEVERITY_RAIL[s]}`} />
              {SEVERITY_LABEL[s]}
            </dt>
            <dd className="mt-1.5 font-display text-2xl font-bold tracking-tight tabular-nums">{counts[s]}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function TrustPage() {
  return (
    <section className="premium-scope space-y-8">
      <PageHeader
        title="Trust & audit"
        description={<>How reliable each provider is, what the risk rules caught, and the evidence kept for later (<Term id="anchored" /> records).</>}
        next="Look at Critical events first. Each links to the request that caused it."
        eyebrow={<StatusBadge tone="neutral">Illustrative demo data</StatusBadge>}
      />

      <div className="space-y-3">
        <SectionHeading title="Provider reliability" hint="Signals Aegora weighs before a payment is allowed." />
        {PROVIDER_RELIABILITY.length === 0 ? (
          <EmptyState title="No provider history yet" description="Reliability appears here after a provider has been paid at least once." />
        ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {PROVIDER_RELIABILITY.map((provider) => (
            <li key={provider.providerName}>
              <Card className="h-full !rounded-[1.4rem] sm:!p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold tracking-tight">{provider.providerName}</h3>
                  <div className="flex flex-wrap gap-2">
                    <StatusBadge tone={VERIFICATION_TONE[provider.verification]}>
                      {VERIFICATION_LABEL[provider.verification]}
                    </StatusBadge>
                    <StatusBadge tone={HEALTH_TONE[provider.health]}>{HEALTH_LABEL[provider.health]}</StatusBadge>
                  </div>
                </div>
                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-brand-ice" aria-hidden="true">
                  <div
                    className={`reveal-x h-full rounded-full ${Number.parseFloat(provider.successRate) >= 97 ? "bg-ok" : "bg-warn"}`}
                    style={{ width: `${Math.min(100, Math.max(0, Number.parseFloat(provider.successRate) || 0))}%` }}
                  />
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-3 text-sm">
                  <Metric label="Success" value={provider.successRate} />
                  <Metric label="Median response" value={provider.medianResponse} />
                  <Metric label="Paid requests" value={String(provider.paidRequests)} />
                </dl>
                <p className="mt-3 text-xs text-brand-muted">
                  {provider.incidents === 0
                    ? "No incidents recorded."
                    : `${provider.incidents} incident${provider.incidents === 1 ? "" : "s"} recorded.`}{" "}
                  Checked {formatUtc(provider.lastChecked)}.
                </p>
              </Card>
            </li>
          ))}
        </ul>
        )}
      </div>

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
        <RiskPulse />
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
          hint="Compact hashes anchored on Base Sepolia. Sensitive payloads stay off-chain."
        />
        <Notice>
          An anchored hash shows that a record existed and has not been changed since it was anchored.
          It is not proof that a payment settled, and it does not by itself stop a wallet from
          spending, so enforcement stays with Aegora&apos;s payment path.
        </Notice>
        {EVIDENCE_ANCHORS.length === 0 ? (
          <EmptyState title="No on-chain evidence yet" description="Policy and receipt fingerprints appear here once they are anchored." />
        ) : (
        <ul className="grid gap-3.5">
          {EVIDENCE_ANCHORS.map((anchor) => (
            <li key={anchor.id}>
              <Card className="!rounded-[1.4rem] !p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold">
                    {anchor.kind} <span className="font-normal text-brand-muted">· {anchor.subject}</span>
                  </p>
                  <span className="text-xs text-brand-muted">{formatUtc(anchor.anchoredAt)}</span>
                </div>
                <p className="mt-1.5 text-xs text-brand-muted">
                  Hash <code className="font-mono">{shortHash(anchor.hash)}</code> · chain tx{" "}
                  <code className="font-mono">{shortHash(anchor.chainTx)}</code> · {anchor.network}
                </p>
              </Card>
            </li>
          ))}
        </ul>
        )}
      </div>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-brand-muted">{label}</dt>
      <dd className="mt-0.5 font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
