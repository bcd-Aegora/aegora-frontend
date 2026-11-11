"use client";

import { useState } from "react";
import {
  Button,
  Card,
  EmptyState,
  Facts,
  FilterChips,
  Notice,
  PageHeader,
  StatusBadge,
  type FilterOption,
  Term,
} from "@/components/ui";
import { formatAmount } from "@/lib/format";
import { INITIAL_SERVICES } from "./mockProviders";
import { HEALTH_LABEL, HEALTH_TONE, VERIFICATION_LABEL, VERIFICATION_TONE } from "./statusStyles";
import type { Service } from "./types";

type Filter = "ALL" | "ALLOWED" | "NOT_ALLOWED";

/** Colour stripe down the left edge of a service card; the verification badge says it in words. */
const RAIL = { VERIFIED: "bg-ok", PENDING: "bg-warn", UNVERIFIED: "bg-bad" } as const;

export function ServicesPage() {
  const [services, setServices] = useState<Service[]>(INITIAL_SERVICES);
  const [filter, setFilter] = useState<Filter>("ALL");
  const [feedback, setFeedback] = useState<{ tone: "success" | "warning"; text: string } | null>(null);
  // Allowing a risky service needs an explicit second step that spells out the consequence.
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const options: FilterOption<Filter>[] = [
    { value: "ALL", label: "All", count: services.length },
    { value: "ALLOWED", label: "Allowed", count: services.filter((s) => s.allowed).length },
    { value: "NOT_ALLOWED", label: "Not allowed", count: services.filter((s) => !s.allowed).length },
  ];
  const visible = services.filter(
    (s) => filter === "ALL" || (filter === "ALLOWED" ? s.allowed : !s.allowed),
  );
  const uncovered = services.filter((s) => s.allowed && !s.coveredByPolicy).length;

  const isRisky = (service: Service) => service.verification !== "VERIFIED" || service.health !== "HEALTHY";

  const toggle = (service: Service) => {
    if (!service.allowed && isRisky(service) && confirmingId !== service.id) {
      setConfirmingId(service.id);
      return;
    }
    setConfirmingId(null);
    setServices((current) =>
      current.map((item) => (item.id === service.id ? { ...item, allowed: !item.allowed } : item)),
    );
    setFeedback(
      service.allowed
        ? {
            tone: "success",
            text: `${service.providerName} · ${service.name} removed. Agents can no longer pay it. Demo only: nothing was saved.`,
          }
        : service.verification !== "VERIFIED"
          ? {
              tone: "warning",
              text: `${service.providerName} is not verified. Allowing it lets agents propose payments, but policies requiring verified providers will still refuse them. Demo only.`,
            }
          : {
              tone: "success",
              text: `${service.providerName} · ${service.name} allowed. Each payment is still checked against policy. Demo only.`,
            },
    );
  };

  return (
    <section className="space-y-6">
      <PageHeader
        title="Service catalog"
        description={<>The <Term id="provider">providers</Term> and services your agents may pay. Check the price, <Term id="asset" /> and <Term id="network" /> before you allow one.</>}
        next="Allow only providers you trust. Prefer ones marked Verified."
        eyebrow={<StatusBadge tone="neutral">Demo data · changes are not saved</StatusBadge>}
      />

      {uncovered > 0 ? (
        <Notice tone="warning">
          {uncovered} allowed service{uncovered === 1 ? " is" : "s are"} not covered by any active
          policy.
        </Notice>
      ) : null}

      <Card tone="featured" className="sm:!p-6">
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { label: "Services", value: services.length, note: "In this workspace" },
            { label: "Allowed", value: services.filter((s) => s.allowed).length, note: "Agents may propose payments" },
            { label: "Verified", value: services.filter((s) => s.verification === "VERIFIED").length, note: "Identity confirmed" },
            { label: "Not healthy", value: services.filter((s) => s.health !== "HEALTHY").length, note: "Degraded or down" },
          ].map((item) => (
            <div key={item.label}>
              <dt className="text-xs font-semibold tracking-wide text-brand-muted uppercase">{item.label}</dt>
              <dd className="mt-1 font-display text-3xl font-bold tracking-tight text-brand-indigo tabular-nums">{item.value}</dd>
              <dd className="text-xs text-brand-muted">{item.note}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <FilterChips label="Filter services" options={options} value={filter} onChange={setFilter} />

      <div className="min-h-5" aria-live="polite">
        {feedback ? <Notice tone={feedback.tone}>{feedback.text}</Notice> : null}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title={services.length === 0 ? "No services yet" : "No services here"}
          description={services.length === 0 ? "Providers register their services before agents can pay them." : "Try a different filter."}
          action={
            services.length > 0 ? (
              <Button variant="secondary" onClick={() => setFilter("ALL")}>
                Show all services
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {visible.map((service) => (
            <li key={service.id}>
              <Card className="relative flex h-full flex-col gap-4 overflow-hidden pl-6 sm:pl-7" tone={service.verification === "UNVERIFIED" ? "danger" : "default"}>
                <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1.5 ${RAIL[service.verification]}`} />
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-lg font-semibold tracking-tight break-words">{service.name}</h2>
                    <p className="text-sm text-brand-muted">
                      {service.providerName} · {service.category}
                    </p>
                  </div>
                  <p className="font-display text-xl font-bold tabular-nums">
                    {formatAmount(service.price, service.asset)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <StatusBadge tone={VERIFICATION_TONE[service.verification]}>
                    {VERIFICATION_LABEL[service.verification]}
                  </StatusBadge>
                  <StatusBadge tone={HEALTH_TONE[service.health]}>{HEALTH_LABEL[service.health]}</StatusBadge>
                  <StatusBadge tone={service.allowed ? "success" : "neutral"}>
                    {service.allowed ? "Allowed" : "Not allowed"}
                  </StatusBadge>
                  {!service.coveredByPolicy ? <StatusBadge tone="warning">No policy covers this</StatusBadge> : null}
                </div>

                <Facts
                  items={[
                    { label: "Network", value: service.network },
                    { label: "Success rate", value: service.successRate },
                    { label: "Endpoint", value: <span className="font-mono text-xs">{service.endpoint}</span> },
                  ]}
                />

                {service.verification !== "VERIFIED" ? (
                  <p className="text-sm text-bad-ink">
                    Unverified providers are refused by policies that require verification
                    (PROVIDER_NOT_VERIFIED).
                  </p>
                ) : null}

                <div className="mt-auto space-y-3">
                  {confirmingId === service.id ? (
                    <div role="group" aria-label={`Confirm allowing ${service.providerName}`} className="space-y-3 rounded-xl border border-warn/30 bg-warn-soft p-3.5 text-sm text-warn-ink">
                      <p className="font-semibold">
                        Allow {service.providerName} · {service.name} at {formatAmount(service.price, service.asset)} on {service.network}?
                      </p>
                      <p>
                        {service.verification !== "VERIFIED" ? "This provider is not verified. " : ""}
                        {service.health !== "HEALTHY" ? `Its service is ${HEALTH_LABEL[service.health].toLowerCase()}. ` : ""}
                        Agents will be able to propose payments to it. Policies that require verified providers will still refuse them, and every payment is checked against policy first.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Button onClick={() => toggle(service)}>Allow anyway</Button>
                        <Button variant="secondary" onClick={() => setConfirmingId(null)}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button
                      variant={service.allowed ? "danger" : "primary"}
                      onClick={() => toggle(service)}
                      aria-label={`${service.allowed ? "Remove" : "Allow"} ${service.providerName} ${service.name}`}
                    >
                      {service.allowed ? "Remove from workspace" : isRisky(service) ? "Review and allow…" : "Allow in workspace"}
                    </Button>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
