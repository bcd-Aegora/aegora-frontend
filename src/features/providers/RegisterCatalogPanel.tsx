"use client";

import { type FormEvent, type ReactNode, useRef, useState } from "react";
import { Button, Field, Notice, SelectField } from "@/components/ui";
import { formatNetwork } from "./networkName";
import { getRegisterServiceConsequence } from "./consequenceCopy";
import {
  validateProviderDraft,
  validateServiceDraft,
  type ProviderDraftErrors,
  type ServiceDraftErrors,
} from "./validateServiceDraft";

export type RegisterProviderDraft = {
  name: string;
  verified: boolean;
};

export type RegisterServiceDraft = {
  providerId: string;
  externalKey: string;
  name: string;
  payTo: string;
  network: string;
  category: string;
  endpoint: string;
  price: string;
};

type ProviderOption = { id: string; name: string; verified: boolean };

type Props = {
  providers: readonly ProviderOption[];
  /** Demo-only extra fields; live API does not yet accept endpoint or pricing. */
  demoMode?: boolean;
  busy: boolean;
  error: string | null;
  errorTone?: "warning" | "danger";
  onDismissError?: () => void;
  onCreateProvider: (draft: RegisterProviderDraft) => Promise<{ id: string } | void>;
  onCreateService: (draft: RegisterServiceDraft) => void | Promise<void>;
  /** Called whenever the service tab opens, so the parent can fetch the latest providers. */
  onServiceTabOpened?: () => void | Promise<void>;
  onCancel: () => void;
};

const DEFAULT_NETWORK = "eip155:84532";

type Tab = "provider" | "service";
type Step = "form" | "review";

/** Register a provider or attach a paid service. Nothing is saved until the review step is confirmed. */
export function RegisterCatalogPanel({
  providers,
  demoMode = false,
  busy,
  error,
  errorTone = "warning",
  onDismissError,
  onCreateProvider,
  onCreateService,
  onServiceTabOpened,
  onCancel,
}: Props) {
  const [tab, setTab] = useState<Tab>(providers.length > 0 ? "service" : "provider");
  const [step, setStep] = useState<Step>("form");
  const [providerName, setProviderName] = useState("");
  const [verified, setVerified] = useState(false);
  const [providerId, setProviderId] = useState(providers[0]?.id ?? "");
  const [externalKey, setExternalKey] = useState("");
  const [serviceName, setServiceName] = useState("");
  const [payTo, setPayTo] = useState("");
  const [network, setNetwork] = useState(DEFAULT_NETWORK);
  const [category, setCategory] = useState("data");
  const [endpoint, setEndpoint] = useState("");
  const [price, setPrice] = useState("");
  const [providerErrors, setProviderErrors] = useState<ProviderDraftErrors>({});
  const [serviceErrors, setServiceErrors] = useState<ServiceDraftErrors>({});
  const inFlight = useRef(false);

  const switchTab = (next: Tab) => {
    setTab(next);
    setStep("form");
    setProviderErrors({});
    setServiceErrors({});
    onDismissError?.();
    if (next === "service") {
      void Promise.resolve(onServiceTabOpened?.()).catch(() => {
        // A failed refresh keeps the providers already on screen.
      });
    }
  };

  const effectiveProviderId = providers.some((p) => p.id === providerId)
    ? providerId
    : (providers[0]?.id ?? "");

  const providerDraft = (): RegisterProviderDraft => ({ name: providerName.trim(), verified });
  const serviceDraft = (): RegisterServiceDraft => ({
    providerId: effectiveProviderId,
    externalKey: externalKey.trim(),
    name: serviceName.trim(),
    payTo: payTo.trim(),
    network: network.trim(),
    category: category.trim(),
    endpoint: endpoint.trim(),
    price: price.trim(),
  });

  const reviewProvider = (event: FormEvent) => {
    event.preventDefault();
    onDismissError?.();
    const errors = validateProviderDraft(providerDraft());
    setProviderErrors(errors);
    if (Object.keys(errors).length === 0) setStep("review");
  };

  const reviewService = (event: FormEvent) => {
    event.preventDefault();
    onDismissError?.();
    const errors = validateServiceDraft(serviceDraft(), { requireCommerceDetails: demoMode });
    setServiceErrors(errors);
    if (Object.keys(errors).length === 0) setStep("review");
  };

  const confirm = async () => {
    if (inFlight.current || busy) return;
    inFlight.current = true;
    try {
      if (tab === "provider") {
        const created = await onCreateProvider(providerDraft());
        setProviderName("");
        setVerified(false);
        if (created && created.id) setProviderId(created.id);
        // A provider exists to carry a service, so continue on that tab with the new one selected.
        switchTab("service");
        return;
      }
      await onCreateService(serviceDraft());
    } finally {
      inFlight.current = false;
    }
  };

  const selectedProvider = providers.find((p) => p.id === effectiveProviderId);
  const selectedProviderName = selectedProvider?.name ?? effectiveProviderId;
  const draft = serviceDraft();

  return (
    <div className="space-y-4 rounded-[1.35rem] border border-ink/5 bg-white/70 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full bg-brand-ice p-1 text-sm font-semibold">
          <button
            type="button"
            className={`rounded-full px-3.5 py-1.5 ${tab === "provider" ? "bg-white text-brand-indigo shadow-sm" : "text-brand-muted"}`}
            onClick={() => switchTab("provider")}
            disabled={busy}
          >
            New provider
          </button>
          <button
            type="button"
            className={`rounded-full px-3.5 py-1.5 ${tab === "service" ? "bg-white text-brand-indigo shadow-sm" : "text-brand-muted"}`}
            onClick={() => switchTab("service")}
            disabled={busy || providers.length === 0}
          >
            New service
          </button>
        </div>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>

      {error ? <Notice tone={errorTone}>{error}</Notice> : null}

      {step === "review" ? (
        <section aria-label="Review before registering" className="space-y-4">
          <h3 className="font-display text-base font-semibold">Review before registering</h3>
          {tab === "provider" ? (
            <dl className="divide-y divide-ink/5 text-sm">
              <ReviewRow label="Provider name">{providerName.trim()}</ReviewRow>
              <ReviewRow label="Verification">
                Self-declared verified:{" "}
                {verified
                  ? "Yes (payments to this provider pass the verified-provider check)"
                  : "No (payments are blocked until it is verified)"}
              </ReviewRow>
            </dl>
          ) : (
            <>
              <dl className="divide-y divide-ink/5 text-sm">
                <ReviewRow label="Provider">{selectedProviderName}</ReviewRow>
                <ReviewRow label="Provider verification">
                  {selectedProvider?.verified
                    ? "Self-declared verified"
                    : "Not verified (payments will be blocked)"}
                </ReviewRow>
                <ReviewRow label="Service name">{draft.name}</ReviewRow>
                <ReviewRow label="External key">{draft.externalKey}</ReviewRow>
                <ReviewRow label="Category">{draft.category || "None"}</ReviewRow>
                {demoMode ? (
                  <>
                    <ReviewRow label="API endpoint">{draft.endpoint}</ReviewRow>
                    <ReviewRow label="Price per request">{draft.price} USDC</ReviewRow>
                  </>
                ) : null}
                <ReviewRow label="Network">{formatNetwork(draft.network)}</ReviewRow>
                <ReviewRow label="Pay-to address">
                  <span className="font-mono text-xs break-all">{draft.payTo}</span>
                </ReviewRow>
              </dl>
              <div className="space-y-1 rounded-xl bg-warn-soft p-3 text-sm text-warn-ink">
                <p>
                  Payments for this service are sent to{" "}
                  <span className="font-mono text-xs break-all">{draft.payTo}</span>.
                </p>
                <p>
                  Registered network: {formatNetwork(draft.network)}. Each payment&apos;s network
                  comes from the request and must be allowed by the agent&apos;s Spending rules.
                </p>
              </div>
            </>
          )}
          <p className="text-sm text-brand-muted">
            {tab === "provider"
              ? demoMode
                ? "Demo only: this registration is temporary and will disappear when the page is refreshed. No payment or backend registration occurs."
                : "Agents pay a provider through its services. Spending rules still decide every payment."
              : getRegisterServiceConsequence(demoMode)}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => void confirm()} disabled={busy}>
              {busy ? "Saving…" : "Confirm and register"}
            </Button>
            <Button variant="secondary" onClick={() => {
                  setStep("form");
                  onDismissError?.();
                }} disabled={busy}>
              Back
            </Button>
          </div>
        </section>
      ) : tab === "provider" ? (
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={reviewProvider} noValidate>
          <Field
            label="Provider name"
            value={providerName}
            onChange={(e) => setProviderName(e.target.value)}
            maxLength={80}
            placeholder="Orbital Search"
            error={providerErrors.name}
          />
          <label className="flex items-end gap-2 pb-2 text-sm">
            <input
              type="checkbox"
              checked={verified}
              onChange={(e) => setVerified(e.target.checked)}
              className="h-4 w-4 rounded border-ink/20"
            />
            Self-declared verified (set by you, not checked by Aegora). Payments to providers not marked verified are always blocked.
          </label>
          <div className="sm:col-span-2">
            <Button type="submit">Review</Button>
          </div>
        </form>
      ) : (
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={reviewService} noValidate>
          <SelectField
            id="reg-provider"
            label="Provider"
            appearance="soft"
            value={effectiveProviderId}
            onChange={(e) => setProviderId(e.target.value)}
            error={serviceErrors.providerId}
          >
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </SelectField>
          <Field
            label="External key"
            value={externalKey}
            onChange={(e) => setExternalKey(e.target.value)}
            hint="Stable id used as paymentRequest.providerId"
            placeholder="prov_orbital_search"
            error={serviceErrors.externalKey}
          />
          <Field
            label="Service name"
            value={serviceName}
            onChange={(e) => setServiceName(e.target.value)}
            placeholder="Deep search"
            error={serviceErrors.name}
          />
          <Field
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="data"
            error={serviceErrors.category}
          />
          {demoMode ? (
            <>
              <Field
                label="API endpoint"
                value={endpoint}
                onChange={(e) => setEndpoint(e.target.value)}
                placeholder="https://api.example.com/stocks"
                hint="A demo API URL to display in the catalog."
                error={serviceErrors.endpoint}
                className="sm:col-span-2"
              />
              <Field
                label="Price per request (USDC)"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0.50"
                hint="A positive amount, up to 6 decimal places."
                error={serviceErrors.price}
              />
            </>
          ) : null}
          <Field
            label="Pay-to address"
            value={payTo}
            onChange={(e) => setPayTo(e.target.value)}
            className="font-mono text-xs sm:col-span-2"
            hint="The wallet that receives agents' payments. Check every character."
            placeholder="0x…"
            error={serviceErrors.payTo}
          />
          <Field
            label="Network"
            value={network}
            onChange={(e) => setNetwork(e.target.value)}
            hint="CAIP-2 id, e.g. eip155:84532 (Base Sepolia)"
            error={serviceErrors.network}
          />
          <div className="flex items-end">
            <Button type="submit">Review</Button>
          </div>
        </form>
      )}
    </div>
  );
}

function ReviewRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-2.5 sm:grid-cols-[10rem_1fr] sm:gap-4">
      <dt className="font-semibold text-brand-muted">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
