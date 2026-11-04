import { Card, Facts, Notice, PageHeader, SectionHeading, StatusBadge } from "@/components/ui";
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

  return (
    <section className="space-y-8">
      <PageHeader
        title="Provider"
        description="What a service provider sees: the services it sells, verified usage and where funds settle."
        eyebrow={<StatusBadge tone="neutral">{`Demo view · ${PROVIDER}`}</StatusBadge>}
      />

      <Card>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-semibold tracking-tight">{PROVIDER}</h2>
          <StatusBadge tone={VERIFICATION_TONE[verification]}>{VERIFICATION_LABEL[verification]}</StatusBadge>
          <StatusBadge tone={HEALTH_TONE[health]}>{HEALTH_LABEL[health]}</StatusBadge>
        </div>
        <p className="mt-1 text-sm text-brand-muted">
          Verified providers can be paid by agents whose policies require verification.
        </p>
        <div className="mt-4">
          <Facts
            columns={3}
            items={[
              { label: "Receiving wallet", value: "0x5bD0…a913" },
              { label: "Network", value: "Base Sepolia" },
              { label: "Custody", value: "Provider-controlled" },
            ]}
          />
        </div>
      </Card>

      <div className="space-y-3">
        <SectionHeading title="Services and prices" hint="Agents see this price before any payment is proposed." />
        <ul className="grid gap-2.5">
          {services.map((service) => (
            <li key={service.id}>
              <Card className="!p-4">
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
      </div>

      <div className="space-y-3">
        <SectionHeading title="Incoming payments" hint="Verified usage with settlement status." />
        <ul className="grid gap-2.5">
          {INCOMING.map((payment) => (
            <li key={payment.id}>
              <Card className="!p-4">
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
              </Card>
            </li>
          ))}
        </ul>
      </div>

      <Notice>
        Provider onboarding, verification and payout changes need the Aegora API. Aegora never holds
        provider funds.
      </Notice>
    </section>
  );
}
