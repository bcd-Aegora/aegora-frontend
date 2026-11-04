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
} from "@/components/ui";
import { formatAmount } from "@/lib/format";
import { INITIAL_SERVICES } from "./mockProviders";
import { HEALTH_LABEL, HEALTH_TONE, VERIFICATION_LABEL, VERIFICATION_TONE } from "./statusStyles";
import type { Service } from "./types";

type Filter = "ALL" | "ALLOWED" | "NOT_ALLOWED";

export function ServicesPage() {
  const [services, setServices] = useState<Service[]>(INITIAL_SERVICES);
  const [filter, setFilter] = useState<Filter>("ALL");
  const [feedback, setFeedback] = useState<{ tone: "success" | "warning"; text: string } | null>(null);

  const options: FilterOption<Filter>[] = [
    { value: "ALL", label: "All", count: services.length },
    { value: "ALLOWED", label: "Allowed", count: services.filter((s) => s.allowed).length },
    { value: "NOT_ALLOWED", label: "Not allowed", count: services.filter((s) => !s.allowed).length },
  ];
  const visible = services.filter(
    (s) => filter === "ALL" || (filter === "ALLOWED" ? s.allowed : !s.allowed),
  );
  const uncovered = services.filter((s) => s.allowed && !s.coveredByPolicy).length;

  const toggle = (service: Service) => {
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
        title="Services"
        description="Providers and endpoints your agents may pay. Check price, asset and network before you allow one."
        eyebrow={<StatusBadge tone="neutral">Demo data · changes are not saved</StatusBadge>}
      />

      {uncovered > 0 ? (
        <Notice tone="warning">
          {uncovered} allowed service{uncovered === 1 ? " is" : "s are"} not covered by any active
          policy.
        </Notice>
      ) : null}

      <FilterChips label="Filter services" options={options} value={filter} onChange={setFilter} />

      <div className="min-h-5" aria-live="polite">
        {feedback ? <Notice tone={feedback.tone}>{feedback.text}</Notice> : null}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title="No services here"
          description="Try a different filter."
          action={
            <Button variant="secondary" onClick={() => setFilter("ALL")}>
              Show all services
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {visible.map((service) => (
            <li key={service.id}>
              <Card className="flex h-full flex-col gap-4" tone={service.verification === "UNVERIFIED" ? "danger" : "default"}>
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

                <div className="mt-auto">
                  <Button
                    variant={service.allowed ? "danger" : "primary"}
                    onClick={() => toggle(service)}
                    aria-label={`${service.allowed ? "Remove" : "Allow"} ${service.providerName} ${service.name}`}
                  >
                    {service.allowed ? "Remove from workspace" : "Allow in workspace"}
                  </Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
