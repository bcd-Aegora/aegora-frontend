"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button, EmptyState, FigureStrip, Notice, PageHeader, StatusBadge, Term } from "@/components/ui";
import { ApiClient } from "@/lib/api/client";
import { describeApiError, type ApiFailure } from "@/lib/api/describeApiError";
import type { ApiProvider } from "@/lib/api/types";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import { DEMO_SERVICES } from "./mockProviders";
import { applyServiceUpdate, mapCatalogToServices } from "./mapCatalog";
import type { SaveDetailsResult } from "./ServiceEditForm";
import type { ServicePatch } from "./servicePatch";
import {
  RegisterCatalogPanel,
  type RegisterProviderDraft,
  type RegisterServiceDraft,
} from "./RegisterCatalogPanel";
import {
  DEFAULT_QUERY,
  catalogView,
  categoriesOf,
  isNarrowed,
  isUncovered,
  listServices,
  needsAttention,
  parseOpenService,
  parseQuery,
  toSearchString,
  type AllowedFilter,
  type ListingQuery,
} from "./serviceListing";
import { ServiceDrawer, type DrawerFeedback } from "./ServiceDrawer";
import { ServiceHistory } from "./ServiceHistorySection";
import { ServiceTable } from "./ServiceTable";
import { ServiceToolbar } from "./ServiceToolbar";
import type { Service } from "./types";

export function ServicesPage({
  workspaceId = "ws_demo",
  role = "owner",
}: {
  workspaceId?: string;
  role?: SessionRole;
}) {
  const searchParams = useSearchParams();
  const api = useMemo(() => new ApiClient({ workspaceId }), [workspaceId]);
  const live = api.isConfigured();
  const canWrite = can(role, WorkspacePermissions.PROVIDERS_WRITE);

  const [services, setServices] = useState<Service[]>(live ? [] : DEMO_SERVICES);
  const [providers, setProviders] = useState<ApiProvider[]>([]);
  const [loading, setLoading] = useState(live);
  const [loadFailure, setLoadFailure] = useState<ApiFailure | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [registering, setRegistering] = useState(false);
  const [registerBusy, setRegisterBusy] = useState(false);
  const [registerError, setRegisterError] = useState<string | null>(null);
  const [registerErrorTone, setRegisterErrorTone] = useState<"warning" | "danger">("warning");
  const [query, setQuery] = useState<ListingQuery>(() => parseQuery(searchParams));
  const [openId, setOpenId] = useState<string | null>(() => parseOpenService(searchParams));
  const [feedback, setFeedback] = useState<DrawerFeedback>(null);
  const [historyVersion, setHistoryVersion] = useState(0);
  const triggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!live) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        await api.bootstrapDemo();
        const [providerRows, rows] = await Promise.all([
          api.listProviders(),
          api.listServices(),
        ]);
        if (!cancelled) {
          setProviders(providerRows);
          setServices(mapCatalogToServices(providerRows, rows));
          setLoadFailure(null);
        }
      } catch (error) {
        if (!cancelled) {
          setLoadFailure(
            describeApiError(error, { mode: "loading", subject: "services" }),
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, live, reloadKey]);

  const refreshCatalog = async () => {
    const [providerRows, rows] = await Promise.all([api.listProviders(), api.listServices()]);
    setProviders(providerRows);
    setServices(mapCatalogToServices(providerRows, rows));
  };

  const createProvider = async (draft: RegisterProviderDraft) => {
    if (!live || !canWrite) return;
    setRegisterBusy(true);
    setRegisterError(null);
    try {
      await api.createProvider(draft);
      await refreshCatalog();
      setRegistering(false);
      setFeedback({
        tone: "success",
        text: `${draft.name} registered${draft.verified ? " as self-declared verified" : ""}. Add a service before agents can pay it.`,
      });
    } catch (error) {
      const failure = describeApiError(error, { mode: "saving", subject: "provider" });
      setRegisterErrorTone(failure.tone);
      setRegisterError(failure.text);
    } finally {
      setRegisterBusy(false);
    }
  };

  const createService = async (draft: RegisterServiceDraft) => {
    if (!live || !canWrite) return;
    setRegisterBusy(true);
    setRegisterError(null);
    try {
      await api.createService(draft.providerId, {
        externalKey: draft.externalKey,
        name: draft.name,
        payTo: draft.payTo,
        network: draft.network,
        category: draft.category || undefined,
      });
      await refreshCatalog();
      setRegistering(false);
      setFeedback({
        tone: "success",
        text: `${draft.name} added to the catalog as Active. Agents can request payments to it now; each payment is still checked against Spending rules. You can pause it from the catalog.`,
      });
    } catch (error) {
      const failure = describeApiError(error, { mode: "saving", subject: "service" });
      setRegisterErrorTone(failure.tone);
      setRegisterError(failure.text);
    } finally {
      setRegisterBusy(false);
    }
  };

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
  const view = catalogView({
    loading,
    failed: loadFailure !== null,
    total: services.length,
    visible: visible.length,
  });
  const openService = openId ? (services.find((service) => service.id === openId) ?? null) : null;

  const allowedCount = services.filter((s) => s.allowed).length;
  const counts: Record<AllowedFilter, number> = {
    ALL: services.length,
    ALLOWED: allowedCount,
    NOT_ALLOWED: services.length - allowedCount,
  };
  const attentionCount = services.filter(needsAttention).length;
  const uncovered = services.filter(isUncovered).length;

  const openDrawer = (service: Service, trigger: HTMLElement) => {
    triggerRef.current = trigger;
    setFeedback(null);
    setOpenId(service.id);
  };
  const closeDrawer = () => {
    setFeedback(null);
    setOpenId(null);
  };

  const toggle = async (service: Service) => {
    if (!live) {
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
      return;
    }

    if (!canWrite) {
      setFeedback({
        tone: "warning",
        text: "Your role can view the catalog but cannot change allow status.",
      });
      return;
    }

    setBusyId(service.id);
    try {
      const row = service.allowed
        ? await api.pauseService(service.id)
        : await api.resumeService(service.id);
      setServices((current) =>
        current.map((item) =>
          item.id === service.id
            ? {
                ...item,
                allowed: row.status === "ACTIVE",
                apiStatus: row.status,
              }
            : item,
        ),
      );
      setFeedback({
        tone: "success",
        text: service.allowed
          ? `${service.providerName} · ${service.name} paused. Settle will not use it while inactive.`
          : `${service.providerName} · ${service.name} active again. Policy still decides every payment.`,
      });
      setHistoryVersion((n) => n + 1);
    } catch (error) {
      const failure = describeApiError(error, {
        mode: "saving",
        subject: "service",
      });
      setFeedback({
        tone: failure.tone === "danger" ? "warning" : failure.tone,
        text: failure.text,
      });
    } finally {
      setBusyId(null);
    }
  };

  const saveDetails = async (service: Service, patch: ServicePatch): Promise<SaveDetailsResult> => {
    if (!live || !canWrite) return { ok: false, text: "Your role cannot edit services. Nothing was changed." };
    try {
      const row = await api.updateService(service.id, patch);
      setServices((current) =>
        current.map((item) => (item.id === service.id ? applyServiceUpdate(item, row) : item)),
      );
      setFeedback({ tone: "success", text: `${row.name} details updated. Where payments go is unchanged.` });
      setHistoryVersion((n) => n + 1);
      return { ok: true };
    } catch (error) {
      return { ok: false, text: describeApiError(error, { mode: "saving", subject: "service" }).text };
    }
  };

  return (
    <section className="space-y-6">
      <PageHeader
        title="Service catalog"
        description={<>The <Term id="provider">providers</Term> and services your agents may pay. Check the price, <Term id="asset" /> and <Term id="network" /> before you allow one.</>}
        next="Allow only providers you trust. Prefer ones marked Verified."
        eyebrow={
          <StatusBadge tone={live ? "success" : "neutral"}>
            {live ? "Live catalog · saved in workspace" : "Demo data · changes are not saved"}
          </StatusBadge>
        }
      />

      {loadFailure ? (
        <Notice tone={loadFailure.tone}>
          {loadFailure.text}{" "}
          {loadFailure.retryable ? (
            <Button
              variant="secondary"
              onClick={() => setReloadKey((n) => n + 1)}
            >
              Retry
            </Button>
          ) : null}
        </Notice>
      ) : null}

      {uncovered > 0 ? (
        <Notice tone="warning">
          {uncovered} allowed service{uncovered === 1 ? " is" : "s are"} not covered by any active
          policy.
        </Notice>
      ) : null}

      {live && canWrite ? (
        registering ? (
          <RegisterCatalogPanel
            providers={providers.map((p) => ({ id: p.id, name: p.name, verified: p.verified }))}
            busy={registerBusy}
            error={registerError}
            errorTone={registerErrorTone}
            onDismissError={() => setRegisterError(null)}
            onCreateProvider={createProvider}
            onCreateService={createService}
            onCancel={() => {
              setRegistering(false);
              setRegisterError(null);
            }}
          />
        ) : (
          <div>
            <Button
              variant="secondary"
              onClick={() => {
                setFeedback(null);
                setRegisterError(null);
                setRegistering(true);
              }}
            >
              Register provider or service
            </Button>
          </div>
        )
      ) : null}

      {services.length > 0 ? (
        <FigureStrip
          items={[
            { label: "Services", value: services.length },
            { label: "Allowed", value: allowedCount },
            { label: "Verified", value: services.filter((s) => s.verification === "VERIFIED").length },
            { label: "Need attention", value: attentionCount },
          ]}
        />
      ) : null}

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

      {view === "loading" ? (
        <EmptyState title="Loading services…" description="Fetching the workspace catalog." />
      ) : view === "empty" ? (
        <EmptyState
          title="No services yet"
          description={
            live
              ? "Register a provider and service so agents have something to pay."
              : "Providers register their services before agents can pay them."
          }
          action={
            live && canWrite && !registering ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setFeedback(null);
                  setRegisterError(null);
                  setRegistering(true);
                }}
              >
                Register provider or service
              </Button>
            ) : undefined
          }
        />
      ) : view === "no-match" ? (
        <EmptyState
          title="No services match"
          description="Try a different search, category or status, or clear the filters."
          action={
            <Button variant="secondary" onClick={clearFilters}>
              Clear filters
            </Button>
          }
        />
      ) : view === "list" ? (
        <ServiceTable services={visible} onOpen={openDrawer} />
      ) : null /* "failed": the notice above says so and offers Retry */}

      {openService ? (
        <ServiceDrawer
          key={openService.id}
          service={openService}
          feedback={feedback}
          busy={busyId === openService.id}
          canEdit={live && canWrite}
          onSaveDetails={saveDetails}
          history={live ? <ServiceHistory api={api} serviceId={openService.id} reloadKey={historyVersion} /> : undefined}
          onToggle={toggle}
          onClose={closeDrawer}
        />
      ) : null}
    </section>
  );
}
