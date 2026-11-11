"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button, EmptyState, HeroSummary, Notice, PageHeader, StatusBadge, Term } from "@/components/ui";
import { INITIAL_SERVICES } from "./mockProviders";
import {
  DEFAULT_QUERY,
  categoriesOf,
  isNarrowed,
  listServices,
  needsAttention,
  parseOpenService,
  parseQuery,
  toSearchString,
  type AllowedFilter,
  type ListingQuery,
} from "./serviceListing";
import { ServiceDrawer, type DrawerFeedback } from "./ServiceDrawer";
import { ServiceTable } from "./ServiceTable";
import { ServiceToolbar } from "./ServiceToolbar";
import type { Service } from "./types";

export function ServicesPage() {
  const searchParams = useSearchParams();
  const [services, setServices] = useState<Service[]>(INITIAL_SERVICES);
  const [query, setQuery] = useState<ListingQuery>(() => parseQuery(searchParams));
  const [openId, setOpenId] = useState<string | null>(() => parseOpenService(searchParams));
  const [feedback, setFeedback] = useState<DrawerFeedback>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  // Mirror the query and open service into the URL so a view survives refresh and can be shared.
  useEffect(() => {
    const qs = toSearchString(query, openId);
    const path = window.location.pathname;
    window.history.replaceState(null, "", qs ? `${path}?${qs}` : path);
  }, [query, openId]);

  // Give focus back to the row that opened the drawer once it has closed.
  useEffect(() => {
    if (openId === null) triggerRef.current?.focus();
  }, [openId]);

  const updateQuery = (patch: Partial<ListingQuery>) => setQuery((current) => ({ ...current, ...patch }));
  /** Resets search and filters but keeps the chosen sort: sorting is a preference, not a filter. */
  const clearFilters = () => setQuery((current) => ({ ...DEFAULT_QUERY, sort: current.sort }));

  const visible = useMemo(() => listServices(services, query), [services, query]);
  const categories = useMemo(() => categoriesOf(services), [services]);
  const narrowed = isNarrowed(query);
  const openService = openId ? (services.find((service) => service.id === openId) ?? null) : null;

  const allowedCount = services.filter((s) => s.allowed).length;
  const counts: Record<AllowedFilter, number> = {
    ALL: services.length,
    ALLOWED: allowedCount,
    NOT_ALLOWED: services.length - allowedCount,
  };
  const attentionCount = services.filter(needsAttention).length;
  const uncovered = services.filter((s) => s.allowed && !s.coveredByPolicy).length;

  const openDrawer = (service: Service, trigger: HTMLElement) => {
    triggerRef.current = trigger;
    setFeedback(null);
    setOpenId(service.id);
  };
  const closeDrawer = () => {
    setFeedback(null);
    setOpenId(null);
  };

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

      <HeroSummary
        ariaLabel="Service catalog summary"
        label="Services in the catalog"
        value={services.length}
        note="Counts come from the loaded list. Policy still decides every payment."
        figures={[
          { label: "Allowed", value: allowedCount, dot: "bg-ok" },
          { label: "Verified", value: services.filter((s) => s.verification === "VERIFIED").length, dot: "bg-brand-periwinkle" },
          { label: "Needs attention", value: attentionCount, dot: "bg-warn" },
        ]}
      />

      {services.length > 0 ? (
        <ServiceToolbar
          query={query}
          onChange={updateQuery}
          categories={categories}
          counts={counts}
          attentionCount={attentionCount}
          narrowed={narrowed}
          onClear={clearFilters}
        />
      ) : null}

      <div className="min-h-5" aria-live="polite">
        {feedback && !openService ? <Notice tone={feedback.tone}>{feedback.text}</Notice> : null}
      </div>

      {services.length > 0 && narrowed ? (
        <p role="status" className="-mt-2 text-sm text-brand-muted">
          Showing {visible.length} of {services.length} {services.length === 1 ? "service" : "services"}.
        </p>
      ) : null}

      {services.length === 0 ? (
        <EmptyState
          title="No services yet"
          description="Providers register their services before agents can pay them."
        />
      ) : visible.length === 0 ? (
        <EmptyState
          title="No services match"
          description="Try a different search, category or status, or clear the filters."
          action={
            <Button variant="secondary" onClick={clearFilters}>
              Clear filters
            </Button>
          }
        />
      ) : (
        <ServiceTable services={visible} onOpen={openDrawer} />
      )}

      {openService ? (
        <ServiceDrawer
          key={openService.id}
          service={openService}
          feedback={feedback}
          onToggle={toggle}
          onClose={closeDrawer}
        />
      ) : null}
    </section>
  );
}
