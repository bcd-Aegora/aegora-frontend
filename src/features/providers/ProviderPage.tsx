"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Button,
  Card,
  EmptyState,
  Facts,
  Notice,
  PageHeader,
  SectionHeading,
  StatusBadge,
} from "@/components/ui";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { ApiClient } from "@/lib/api/client";
import { describeApiError, type ApiFailure } from "@/lib/api/describeApiError";
import type { ApiPaidService, ApiProvider } from "@/lib/api/types";
import { formatAmount, formatUtc, shortHash } from "@/lib/format";
import { mapApiTransactions } from "@/features/transactions/mapTransactions";
import type { Transaction } from "@/features/transactions/types";
import { INITIAL_SERVICES } from "./mockProviders";
import { HEALTH_LABEL, HEALTH_TONE, VERIFICATION_LABEL, VERIFICATION_TONE } from "./statusStyles";

/** Demo: the provider's own view, shown for Orbital Search. */
const DEMO_PROVIDER = "Orbital Search";

const DEMO_INCOMING = [
  {
    id: "pay_3321",
    at: "2026-11-04T09:27:00.000Z",
    service: "Deep search",
    amount: "3.00",
    asset: "USDC",
    status: "Settled",
    tone: "success" as const,
    tx: "0x7ad3f1c9e4b60285d17a3c9e0f48b6d2a51c7e93",
  },
  {
    id: "pay_3318",
    at: "2026-11-04T07:44:00.000Z",
    service: "Deep search",
    amount: "3.00",
    asset: "USDC",
    status: "Settled",
    tone: "success" as const,
    tx: "0x1f6c93a0d7e24b85c10a9e3d68b4f7250ce1a937",
  },
  {
    id: "pay_3315",
    at: "2026-11-03T16:02:00.000Z",
    service: "Deep search",
    amount: "3.00",
    asset: "USDC",
    status: "Confirming",
    tone: "warning" as const,
    tx: "0xb08e5d12c7a3f96410de8a25c3b7f19640a2d8e5",
  },
] as const;

type Incoming = {
  id: string;
  at: string;
  service: string;
  amount: string;
  asset: string;
  status: string;
  tone: "success" | "warning" | "danger" | "neutral";
  tx?: string;
};

type StudioService = {
  id: string;
  name: string;
  endpoint: string;
  price: string;
  asset: string;
  network: string;
  payTo?: string;
};

function networkLabel(network: string): string {
  if (network === "eip155:84532") return "Base Sepolia";
  if (network === "eip155:8453") return "Base";
  return network;
}

function incomingFromLedger(
  provider: ApiProvider,
  services: readonly ApiPaidService[],
  transactions: readonly Transaction[],
): Incoming[] {
  const keys = new Set(services.filter((s) => s.providerId === provider.id).map((s) => s.externalKey));
  keys.add(provider.id);
  return transactions
    .filter((tx) => (tx.providerId ? keys.has(tx.providerId) : tx.providerName === provider.name))
    .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
    .slice(0, 20)
    .map((tx) => ({
      id: tx.id,
      at: tx.requestedAt,
      service: tx.serviceName,
      amount: tx.amount,
      asset: tx.asset,
      status:
        tx.outcome === "SETTLED"
          ? "Settled"
          : tx.outcome === "APPROVED_SETTLING"
            ? "Confirming"
            : tx.outcome === "REFUSED" || tx.outcome === "REJECTED"
              ? "Failed"
              : "Pending",
      tone:
        tx.outcome === "SETTLED"
          ? ("success" as const)
          : tx.outcome === "APPROVED_SETTLING"
            ? ("warning" as const)
            : tx.outcome === "REFUSED" || tx.outcome === "REJECTED"
              ? ("danger" as const)
              : ("neutral" as const),
      tx: tx.txHash,
    }));
}

export function ProviderPage({ workspaceId = "ws_demo" }: { workspaceId?: string }) {
  const api = useMemo(() => new ApiClient({ workspaceId }), [workspaceId]);
  const live = api.isConfigured();

  const [provider, setProvider] = useState<ApiProvider | null>(null);
  const [services, setServices] = useState<StudioService[]>(
    live
      ? []
      : INITIAL_SERVICES.filter((s) => s.providerName === DEMO_PROVIDER).map((s) => ({
          id: s.id,
          name: s.name,
          endpoint: s.endpoint,
          price: s.price,
          asset: s.asset,
          network: s.network,
        })),
  );
  const [incoming, setIncoming] = useState<Incoming[]>(live ? [] : [...DEMO_INCOMING]);
  const [loading, setLoading] = useState(live);
  const [loadFailure, setLoadFailure] = useState<ApiFailure | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!live) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        await api.bootstrapDemo();
        const [providers, serviceRows, agents, txs, receipts] = await Promise.all([
          api.listProviders(),
          api.listServices(),
          api.listAgents(),
          api.listTransactions(),
          api.listReceipts(),
        ]);
        if (cancelled) return;
        const selected =
          providers.find((p) => p.verified) ?? providers[0] ?? null;
        setProvider(selected);
        if (!selected) {
          setServices([]);
          setIncoming([]);
        } else {
          const owned = serviceRows.filter((s) => s.providerId === selected.id);
          setServices(
            owned.map((s) => ({
              id: s.id,
              name: s.name,
              endpoint: `catalog://${s.externalKey}`,
              price: "—",
              asset: "USDC",
              network: networkLabel(s.network),
              payTo: s.payTo,
            })),
          );
          const transactions = mapApiTransactions({
            rows: txs,
            agents,
            services: serviceRows,
            providers,
            receipts,
          });
          setIncoming(incomingFromLedger(selected, serviceRows, transactions));
        }
        setLoadFailure(null);
      } catch (error) {
        if (!cancelled) {
          setLoadFailure(describeApiError(error, { mode: "loading", subject: "provider studio" }));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, live, reloadKey]);

  if (live && loading) return <PageSkeleton />;

  if (loadFailure) {
    return (
      <Notice tone={loadFailure.tone}>
        {loadFailure.text}{" "}
        {loadFailure.retryable ? (
          <Button variant="secondary" onClick={() => setReloadKey((n) => n + 1)}>
            Retry
          </Button>
        ) : null}
      </Notice>
    );
  }

  const name = provider?.name ?? DEMO_PROVIDER;
  const verification = provider
    ? provider.verified
      ? ("VERIFIED" as const)
      : ("UNVERIFIED" as const)
    : ("VERIFIED" as const);
  const health =
    provider?.status === "ACTIVE"
      ? ("HEALTHY" as const)
      : provider
        ? ("DEGRADED" as const)
        : ("HEALTHY" as const);

  const settled = incoming
    .filter((p) => p.status === "Settled")
    .reduce((sum, p) => sum + Number(p.amount), 0);
  const confirming = incoming
    .filter((p) => p.status === "Confirming")
    .reduce((sum, p) => sum + Number(p.amount), 0);
  const payTo = services.find((s) => s.payTo)?.payTo;
  const network = services[0]?.network ?? "Base Sepolia";

  return (
    <section className="premium-scope space-y-8">
      <PageHeader
        title="Provider studio"
        description="The other side of the payment: what a service provider sees. Its services, prices, and the money it has received."
        next={
          live
            ? "Incoming payments come from the workspace settlement ledger for this provider."
            : "Nothing to do here in the demo. It shows what a provider would see."
        }
        eyebrow={
          <StatusBadge tone={live ? "success" : "neutral"}>
            {live ? `Live view · ${name}` : `Demo view · ${name}`}
          </StatusBadge>
        }
      />

      {live && !provider ? (
        <EmptyState
          title="No providers yet"
          description="Register a provider in the service catalog first."
          action={
            <Link href="/services" className="text-sm font-semibold text-brand-indigo underline">
              Open service catalog
            </Link>
          }
        />
      ) : (
        <>
          <section aria-label={`${name} overview`} className="glass rounded-[1.35rem] p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-3xl font-bold tracking-tight text-brand-indigo">{name}</h2>
              <StatusBadge tone={VERIFICATION_TONE[verification]}>
                {VERIFICATION_LABEL[verification]}
              </StatusBadge>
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
                    {item.value === null
                      ? incoming.length
                      : formatAmount(item.value.toFixed(2), "USDC")}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="mt-6">
              <Facts
                columns={3}
                items={[
                  {
                    label: "Receiving wallet",
                    value: payTo ? shortHash(payTo) : "—",
                  },
                  { label: "Network", value: network },
                  { label: "Custody", value: "Provider-controlled" },
                ]}
              />
            </div>
          </section>

          <div className="space-y-3">
            <SectionHeading
              title="Services and prices"
              hint="Agents see this price before any payment is proposed."
              action={
                live ? (
                  <Link
                    href="/services"
                    className="text-sm font-semibold text-brand-indigo underline underline-offset-2"
                  >
                    Manage catalog
                  </Link>
                ) : undefined
              }
            />
            {services.length === 0 ? (
              <EmptyState
                title="No services listed"
                description="This provider has not registered a service yet."
              />
            ) : (
              <ul className="grid gap-3.5">
                {services.map((service) => (
                  <li key={service.id}>
                    <Card className="!rounded-[1.4rem] !p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold">{service.name}</p>
                          <p className="font-mono text-xs break-all text-brand-muted">
                            {service.endpoint}
                          </p>
                        </div>
                        <p className="font-display text-lg font-bold tabular-nums">
                          {service.price === "—"
                            ? "—"
                            : formatAmount(service.price, service.asset)}
                          <span className="ml-1 text-xs font-normal text-brand-muted">
                            per call · {service.network}
                          </span>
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
            {incoming.length < 1 ? (
              <EmptyState
                title="No incoming payments"
                description="Verified payments from agents will appear here with their settlement status."
              />
            ) : (
              <ul className="grid gap-3.5">
                {incoming.map((payment) => (
                  <li key={payment.id}>
                    <Card className="flex gap-4 !rounded-[1.4rem] !p-5">
                      <span
                        aria-hidden="true"
                        className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold ${
                          payment.tone === "success"
                            ? "bg-ok-soft text-ok-ink"
                            : payment.tone === "danger"
                              ? "bg-bad-soft text-bad-ink"
                              : "bg-warn-soft text-warn-ink"
                        }`}
                      >
                        {payment.tone === "success" ? "✓" : payment.tone === "danger" ? "✕" : "…"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-semibold">
                            {payment.service}{" "}
                            <span className="font-normal text-brand-muted">
                              · {formatUtc(payment.at)}
                            </span>
                          </p>
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-semibold tabular-nums">
                              {formatAmount(payment.amount, payment.asset)}
                            </span>
                            <StatusBadge tone={payment.tone}>{payment.status}</StatusBadge>
                          </div>
                        </div>
                        {payment.tx ? (
                          <p className="mt-1 text-xs text-brand-muted">
                            Tx <code className="font-mono">{shortHash(payment.tx)}</code>
                          </p>
                        ) : live ? (
                          <p className="mt-1.5 text-xs">
                            <Link
                              href={`/transactions?tx=${payment.id}`}
                              className="font-semibold text-brand-indigo underline underline-offset-2"
                            >
                              Open in payments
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

          <Notice>
            {live
              ? "Provider verification and pause/resume stay in the service catalog. Aegora never holds provider funds."
              : "Provider onboarding, verification and payout changes need the Aegora API. Aegora never holds provider funds."}
          </Notice>
        </>
      )}
    </section>
  );
}
