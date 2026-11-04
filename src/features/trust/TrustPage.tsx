import Link from "next/link";
import { Card, Notice, PageHeader, SectionHeading, StatusBadge, type StatusTone } from "@/components/ui";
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

export function TrustPage() {
  return (
    <section className="space-y-8">
      <PageHeader
        title="Trust"
        description="How reliable each provider has been, what the risk rules caught, and the evidence kept for later review."
        eyebrow={<StatusBadge tone="neutral">Illustrative demo data</StatusBadge>}
      />

      <div className="space-y-3">
        <SectionHeading title="Provider reliability" hint="Signals Aegora weighs before a payment is allowed." />
        <ul className="grid gap-3 md:grid-cols-2">
          {PROVIDER_RELIABILITY.map((provider) => (
            <li key={provider.providerName}>
              <Card className="h-full">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-semibold">{provider.providerName}</h3>
                  <div className="flex flex-wrap gap-2">
                    <StatusBadge tone={VERIFICATION_TONE[provider.verification]}>
                      {VERIFICATION_LABEL[provider.verification]}
                    </StatusBadge>
                    <StatusBadge tone={HEALTH_TONE[provider.health]}>{HEALTH_LABEL[provider.health]}</StatusBadge>
                  </div>
                </div>
                <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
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
        <ul className="grid gap-2.5">
          {RISK_EVENTS.map((event) => (
            <li key={event.id}>
              <Card className="!p-4">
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
                    {event.transactionId ? ` · ${event.transactionId}` : ""}
                  </p>
                ) : null}
              </Card>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-3">
        <SectionHeading
          title="On-chain evidence"
          hint="Compact hashes anchored on Base Sepolia. Sensitive payloads stay off-chain."
        />
        <Notice>
          An anchored hash proves what was decided and paid. It does not by itself stop a wallet from
          spending, so enforcement stays with Aegora&apos;s payment path.
        </Notice>
        <ul className="grid gap-2.5">
          {EVIDENCE_ANCHORS.map((anchor) => (
            <li key={anchor.id}>
              <Card className="!p-4">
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
