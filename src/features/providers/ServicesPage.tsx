"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button, EmptyState, FigureStrip, Notice, PageHeader, StatusBadge, Term } from "@/components/ui";
import { EmptyCatalogArt, ListedOnlyArt, PriceTagArt, StorefrontArt } from "@/components/art/CatalogArt";
import { HowItWorksStrip, type HowItWorksStep } from "@/components/art/HowItWorksStrip";
import { NoMatchArt } from "@/components/art/Spot";
import { ApiClient } from "@/lib/api/client";
import { forgetLegacyDemoModes } from "@/features/dashboard/legacyDemoMode";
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
import { ServiceTable, ServiceTableSkeleton } from "./ServiceTable";
import { ServiceToolbar } from "./ServiceToolbar";
import type { Service } from "./types";

type ProviderOption = { id: string; name: string; verified: boolean };

// Existing illustrative providers are available when the API catalog is not ready.
const DEMO_PROVIDERS: ProviderOption[] = Array.from(
  new Map<string, ProviderOption>(DEMO_SERVICES.map((service) => [
    service.providerName,
    {
      id: `demo_${service.providerName.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
      name: service.providerName,
      verified: service.verification === "VERIFIED",
    },
  ] as const)).values(),
);

// Local demo data is stored only in this browser, separately for each workspace.
// The live API catalog never reads from or writes to these keys.
const demoCatalogKey = (workspaceId: string) => `aegora.demoCatalog.v1:${workspaceId}`;

type SavedDemoCatalog = { providers: ProviderOption[]; services: Service[] };

function readDemoCatalog(workspaceId: string): SavedDemoCatalog {
  const fallback = (): SavedDemoCatalog => ({
    providers: [...DEMO_PROVIDERS],
    services: [...DEMO_SERVICES],
  });
  try {
    const raw = window.localStorage.getItem(demoCatalogKey(workspaceId));
    if (!raw) return fallback();
    const saved: unknown = JSON.parse(raw);
    if (!saved || typeof saved !== "object") return fallback();
    const data = saved as Partial<SavedDemoCatalog>;
    if (!Array.isArray(data.providers) || !Array.isArray(data.services)) return fallback();
    // Handle malformed or manually edited browser storage without crashing the page.
    const validProviders = data.providers.every((p) => p && typeof p.id === "string" && typeof p.name === "string" && typeof p.verified === "boolean");
    const validServices = data.services.every((s) => s && typeof s.id === "string" && typeof s.providerName === "string" && typeof s.name === "string" && typeof s.allowed === "boolean");
    return validProviders && validServices ? { providers: data.providers, services: data.services } : fallback();
  } catch {
    // Storage may be blocked by browser settings or contain invalid JSON.
    return fallback();
  }
}

const CATALOG_STEPS: readonly HowItWorksStep[] = [
  {
    title: "Register a provider",
    text: "Add a provider you trust. Agents can only pay providers that are verified and active.",
    Art: StorefrontArt,
  },
  {
    title: "Set price, asset and network",
    text: "Each service lists what it costs and where it settles, before any agent pays it.",
    Art: PriceTagArt,
  },
  {
    title: "Agents pay only what is listed",
    text: "A request to a provider that is not in the catalog is stopped.",
    Art: ListedOnlyArt,
  },
];

export function ServicesPage({
  workspaceId = "ws_demo",
  role = "owner",
}: {
  workspaceId?: string;
  role?: SessionRole;
}) {
  const searchParams = useSearchParams();
  const api = useMemo(() => new ApiClient({ workspaceId }), [workspaceId]);
  // Sample catalog only when no API is configured. A live workspace always shows its real catalog.
  const live = api.isConfigured();
  const [storageReady, setStorageReady] = useState(false);
  const canWrite = can(role, WorkspacePermissions.PROVIDERS_WRITE);

  const [services, setServices] = useState<Service[]>(live ? [] : [...DEMO_SERVICES]);
  const [providers, setProviders] = useState<ApiProvider[]>([]);
  const [demoProviders, setDemoProviders] = useState<ProviderOption[]>([...DEMO_PROVIDERS]);
  const providerOptions: ProviderOption[] = live
    ? providers.map((p) => ({ id: p.id, name: p.name, verified: p.verified }))
    : demoProviders;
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

  // Restore saved demo entries and the catalog mode after the component mounts.
  // Keeping this inside an effect avoids accessing localStorage during server rendering.
  useEffect(() => {
    // Restore local demo state after mounting without synchronous effect updates.
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const saved = readDemoCatalog(workspaceId);
      const showDemo = !api.isConfigured();
      forgetLegacyDemoModes(workspaceId);
      setDemoProviders(saved.providers);
      setServices(showDemo ? saved.services : []);
      setLoading(!showDemo);
      setStorageReady(true);
    });
    return () => { cancelled = true; };
  }, [api, workspaceId]);

  // Only demo changes are persisted. API-loaded data is never copied to storage.
  useEffect(() => {
    if (!storageReady || live) return;
    try {
      window.localStorage.setItem(demoCatalogKey(workspaceId), JSON.stringify({
        providers: demoProviders,
        services,
      } satisfies SavedDemoCatalog));
    } catch {
      // Browser storage is optional: demo mode remains usable without it.
    }
  }, [storageReady, live, workspaceId, demoProviders, services]);

  useEffect(() => {
    if (!storageReady || !live) return;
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
  }, [api, live, reloadKey, storageReady]);

  const refreshCatalog = async () => {
    const [providerRows, rows] = await Promise.all([api.listProviders(), api.listServices()]);
    setProviders(providerRows);
    setServices(mapCatalogToServices(providerRows, rows));
  };

  const createProvider = async (
    draft: RegisterProviderDraft,
  ): Promise<{ id: string } | void> => {
    if (!canWrite) return;
    if (!live) {
      const provider = {
        id: `demo_${crypto.randomUUID()}`,
        name: draft.name,
        verified: draft.verified,
      };
      setDemoProviders((current) => [...current, provider]);
      setFeedback({
        tone: "success",
        text: `${draft.name} registered for this demo only. No backend record was created.`,
      });
      return { id: provider.id };
    }
    setRegisterBusy(true);
    setRegisterError(null);
    try {
      const created = await api.createProvider(draft);
      // The panel refreshes the catalog when it opens the service tab, which is where this returns.
      setFeedback({
        tone: "success",
        text: `${draft.name} registered${draft.verified ? " as self-declared verified" : ""}. Add a service before agents can pay it.`,
      });
      return { id: created.id };
    } catch (error) {
      const failure = describeApiError(error, { mode: "saving", subject: "provider" });
      setRegisterErrorTone(failure.tone);
      setRegisterError(failure.text);
    } finally {
      setRegisterBusy(false);
    }
  };

  const createService = async (draft: RegisterServiceDraft) => {
    if (!canWrite) return;
    if (!live) {
      const provider = demoProviders.find((item) => item.id === draft.providerId);
      if (!provider) {
        setRegisterError("Choose an existing provider.");
        return;
      }
      setServices((current) => [...current, {
        id: `demo_service_${crypto.randomUUID()}`,
        providerName: provider.name,
        verification: provider.verified ? "VERIFIED" : "UNVERIFIED",
        name: draft.name,
        category: draft.category || "Data",
        endpoint: draft.endpoint,
        price: draft.price,
        asset: "USDC",
        network: draft.network,
        health: "HEALTHY",
        successRate: "—",
        allowed: true,
        externalKey: draft.externalKey,
        payTo: draft.payTo,
        apiStatus: "ACTIVE",
      }]);
      setRegistering(false);
      setFeedback({
        tone: "success",
        text: `${draft.name} added to the demo catalog. It has not been saved to the backend.`,
      });
      return;
    }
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

  const startRegistering = () => {
    setFeedback(null);
    setRegisterError(null);
    setRegistering(true);
  };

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
      if (!canWrite) {
        setFeedback({ tone: "warning", text: "Your role cannot change service access." });
        return;
      }
      setServices((current) =>
        current.map((item) => item.id === service.id
          ? { ...item, allowed: !item.allowed, apiStatus: item.allowed ? "PAUSED" : "ACTIVE" }
          : item),
      );
      setFeedback(
        service.allowed
          ? {
              tone: "success",
              text: `${service.providerName} · ${service.name} paused. Settle will not use it while inactive. Demo only: saved in this browser, not the backend.`,
            }
          : service.verification !== "VERIFIED" || service.health !== "HEALTHY"
            ? {
                tone: "warning",
                text: `${service.providerName} · ${service.name} active again, but verification or health still needs attention. Demo only: saved in this browser.`,
              }
            : {
                tone: "success",
                text: `${service.providerName} · ${service.name} active again. Each payment is still checked against Spending rules. Demo only: saved in this browser.`,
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
        actions={
          <>
            <StatusBadge tone={live ? "success" : "neutral"}>
              {live ? "Live catalog · saved in workspace" : "Demo catalog · saved in this browser only"}
            </StatusBadge>
            {canWrite && view !== "empty" ? (
              <Button aria-expanded={registering} aria-controls="register-catalog" onClick={startRegistering}>
                Register provider or service
              </Button>
            ) : null}
          </>
        }
      />

      {!canWrite ? (
        <Notice tone="info">
          Your role can view the catalog but cannot register, pause or resume services. Ask an owner to make changes.
        </Notice>
      ) : null}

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
          policy.{" "}
          {query.uncovered ? null : (
            <button
              type="button"
              onClick={() => updateQuery({ uncovered: true })}
              className="font-semibold underline underline-offset-4"
            >
              Show {uncovered === 1 ? "it" : "them"}
            </button>
          )}
        </Notice>
      ) : null}

      {canWrite && registering ? (
        <div id="register-catalog">
          <RegisterCatalogPanel
            providers={providerOptions}
            demoMode={!live}
            busy={registerBusy}
            error={registerError}
            errorTone={registerErrorTone}
            onDismissError={() => setRegisterError(null)}
            onCreateProvider={createProvider}
            onCreateService={createService}
            onServiceTabOpened={live ? refreshCatalog : undefined}
            onCancel={() => {
              setRegistering(false);
              setRegisterError(null);
            }}
          />
        </div>
      ) : null}

      {services.length > 0 ? (
        <FigureStrip
          items={[
            { label: "Services", value: services.length },
            { label: "Active", value: allowedCount },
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
          uncoveredCount={uncovered}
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
        <ServiceTableSkeleton />
      ) : view === "empty" ? (
        <div className="grid gap-4">
        <EmptyState
          art={<EmptyCatalogArt className="w-36" />}
          title="No services yet"
          description={
            live
              ? "Agents can only pay services listed here. Add the providers you trust, with the price, asset and network."
              : "Providers register their services before agents can pay them."
          }
          action={
            canWrite && !registering ? (
              <Button onClick={startRegistering}>Register provider or service</Button>
            ) : undefined
          }
        />
        <HowItWorksStrip label="How the service catalog works" steps={CATALOG_STEPS} />
        </div>
      ) : view === "no-match" ? (
        <EmptyState
          art={<NoMatchArt className="w-32" />}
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
          demo={!live}
          canEdit={live && canWrite}
          canMutate={canWrite}
          onSaveDetails={saveDetails}
          history={live ? <ServiceHistory api={api} serviceId={openService.id} reloadKey={historyVersion} /> : undefined}
          onToggle={toggle}
          onClose={closeDrawer}
        />
      ) : null}
    </section>
  );
}
