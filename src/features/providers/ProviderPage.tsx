import { Card, Facts, Notice, PageHeader, SectionHeading, StatusBadge, EmptyState } from "@/components/ui";
import { formatAmount, formatUtc, shortHash } from "@/lib/format";
import { INITIAL_SERVICES } from "./mockProviders";
import { HEALTH_LABEL, HEALTH_TONE, VERIFICATION_LABEL, VERIFICATION_TONE } from "./statusStyles";

/** Demo: the provider's own view, shown for Orbital Search. */
const PROVIDER = "Orbital Search";

const INCOMING = [
  {
    id: "pay_3321",
    at: "2026-11-04T09:27:00.000Z",
    service: "Deep search",
    amount: "3.00",
    asset: "USDC",
    status: "Settled",
    tone: "success",
    tx: "0x7ad3f1c9e4b60285d17a3c9e0f48b6d2a51c7e93",
  },
  {
    id: "pay_3318",
    at: "2026-11-04T07:44:00.000Z",
    service: "Deep search",
    amount: "3.00",
    asset: "USDC",
    status: "Settled",
    tone: "success",
    tx: "0x1f6c93a0d7e24b85c10a9e3d68b4f7250ce1a937",
  },
  {
    id: "pay_3315",
    at: "2026-11-03T16:02:00.000Z",
    service: "Deep search",
    amount: "3.00",
    asset: "USDC",
    status: "Confirming",
    tone: "warning",
    tx: "0xb08e5d12c7a3f96410de8a25c3b7f19640a2d8e5",
  },
] as const;

export function ProviderPage() {
  const services = INITIAL_SERVICES.filter((s) => s.providerName === PROVIDER);
  const verification = "VERIFIED" as const;
  const health = "HEALTHY" as const;
  // Display-only totals of the demo rows (all USDC). The provider's ledger is the record.
  const total = (status: string) =>
    INCOMING.filter((p) => p.status === status).reduce((sum, p) => sum + Number(p.amount), 0);
  const settled = total("Settled");
  const confirming = total("Confirming");

  return (
    <section className="premium-scope space-y-8">
      <PageHeader
        title="Provider studio"
        description="The other side of the payment: what a service provider sees. Its services, prices, and the money it has received."
        next="Nothing to do here in the demo. It shows what a provider would see."
        eyebrow={<StatusBadge tone="neutral">{`Demo view · ${PROVIDER}`}</StatusBadge>}
      />

      <section aria-label={`${PROVIDER} overview`} className="glass rounded-[1.35rem] p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-display text-3xl font-bold tracking-tight text-brand-indigo">{PROVIDER}</h2>
          <StatusBadge tone={VERIFICATION_TONE[verification]}>{VERIFICATION_LABEL[verification]}</StatusBadge>
          <StatusBadge tone={HEALTH_TONE[health]}>{HEALTH_LABEL[health]}</StatusBadge>
        </div>
        <p className="mt-2 text-sm text-brand-muted">
          Verified providers can be paid by agents whose policies require verification.
        </p>
        <dl className="mt-6 grid gap-4 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-ink/5">
          {[
            { label: "Settled", value: settled, tone: "bg-ok" },
            { label: "Confirming", value: confirming, tone: "bg-warn" },
            { label: "Payments", value: null, tone: "bg-brand-periwinkle" },
          ].map((item) => (
            <div key={item.label} className="sm:px-5 sm:first:pl-0">
              <dt className="flex items-center gap-2 text-sm text-brand-muted">
                <span aria-hidden="true" className={`h-2 w-2 rounded-full ${item.tone}`} />
                {item.label}
              </dt>
              <dd className="mt-1 font-display text-2xl font-bold tracking-tight text-brand-indigo tabular-nums">
                {item.value === null ? INCOMING.length : formatAmount(item.value.toFixed(2), "USDC")}
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-6">
          <Facts
            columns={3}
            items={[
              { label: "Receiving wallet", value: "0x5bD0…a913" },
              { label: "Network", value: "Base Sepolia" },
              { label: "Custody", value: "Provider-controlled" },
            ]}
          />
        </div>
      </section>

      <div className="space-y-3">
        <SectionHeading title="Services and prices" hint="Agents see this price before any payment is proposed." />
        {services.length === 0 ? (
          <EmptyState title="No services listed" description="This provider has not registered a service yet." />
        ) : (
        <ul className="grid gap-3.5">
          {services.map((service) => (
            <li key={service.id}>
              <Card className="!rounded-[1.4rem] !p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{service.name}</p>
                    <p className="font-mono text-xs break-all text-brand-muted">{service.endpoint}</p>
                  </div>
                  <p className="font-display text-lg font-bold tabular-nums">
                    {formatAmount(service.price, service.asset)}
                    <span className="ml-1 text-xs font-normal text-brand-muted">per call · {service.network}</span>
                  </p>
                </div>
              </Card>
            </li>
          ))}
        </ul>
        )}
      </div>

      <div className="space-y-3">
        <SectionHeading title="Incoming payments" hint="Verified usage with settlement status." />
        {INCOMING.length < 1 ? (
          <EmptyState title="No incoming payments" description="Verified payments from agents will appear here with their settlement status." />
        ) : (
        <ul className="grid gap-3.5">
          {INCOMING.map((payment) => (
            <li key={payment.id}>
              <Card className="flex gap-4 !rounded-[1.4rem] !p-5">
                <span
                  aria-hidden="true"
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold ${payment.tone === "success" ? "bg-ok-soft text-ok-ink" : "bg-warn-soft text-warn-ink"}`}
                >
                  {payment.tone === "success" ? "✓" : "…"}
                </span>
                <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold">
                    {payment.service}{" "}
                    <span className="font-normal text-brand-muted">· {formatUtc(payment.at)}</span>
                  </p>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold tabular-nums">
                      {formatAmount(payment.amount, payment.asset)}
                    </span>
                    <StatusBadge tone={payment.tone}>{payment.status}</StatusBadge>
                  </div>
                </div>
                <p className="mt-1 text-xs text-brand-muted">
                  Tx <code className="font-mono">{shortHash(payment.tx)}</code>
                </p>
                </div>
              </Card>
            </li>
          ))}
        </ul>
        )}
      </div>

      <Notice>
        Provider onboarding, verification and payout changes need the Aegora API. Aegora never holds
        provider funds.
      </Notice>
    </section>
  );
}
