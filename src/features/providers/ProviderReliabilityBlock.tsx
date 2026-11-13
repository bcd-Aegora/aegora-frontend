import { StatusBadge } from "@/components/ui";
import { formatUtc } from "@/lib/format";
import { describeIncidents, hasHistory, successBarWidth } from "./reliability";
import { HEALTH_LABEL, HEALTH_TONE, VERIFICATION_LABEL, VERIFICATION_TONE } from "./statusStyles";
import type { ProviderReliability } from "./types";

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-brand-muted">{label}</dt>
      <dd className="mt-0.5 font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

/** Provider-level reliability for the drawer. Read-only; shows an empty state when there is no history. */
export function ProviderReliabilityBlock({
  providerName,
  reliability,
}: {
  providerName: string;
  reliability: ProviderReliability | undefined;
}) {
  return (
    <section aria-label={`${providerName} reliability`} className="space-y-3 rounded-2xl bg-brand-ice/60 p-5">
      <h3 className="font-display text-base font-semibold tracking-tight">About this provider</h3>
      {hasHistory(reliability) ? (
        <>
          <div className="flex flex-wrap gap-2">
            <StatusBadge tone={VERIFICATION_TONE[reliability.verification]}>
              {VERIFICATION_LABEL[reliability.verification]}
            </StatusBadge>
            <StatusBadge tone={HEALTH_TONE[reliability.health]}>{HEALTH_LABEL[reliability.health]}</StatusBadge>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white" aria-hidden="true">
            <div
              className={`h-full rounded-full ${successBarWidth(reliability.successRate) >= 97 ? "bg-ok" : "bg-warn"}`}
              style={{ width: `${successBarWidth(reliability.successRate)}%` }}
            />
          </div>
          <dl className="grid grid-cols-3 gap-3 text-sm">
            <Metric label="Success" value={reliability.successRate} />
            <Metric label="Median response" value={reliability.medianResponse} />
            <Metric label="Paid requests" value={String(reliability.paidRequests)} />
          </dl>
          <p className="text-xs text-brand-muted">
            {describeIncidents(reliability.incidents)} Checked {formatUtc(reliability.lastChecked)}. Shared by every
            service from {providerName}.
          </p>
        </>
      ) : (
        <p className="text-sm text-brand-muted">
          Reliability appears here after this provider has been paid at least once.
        </p>
      )}
    </section>
  );
}
