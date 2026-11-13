"use client";

import { type FormEvent, useState } from "react";
import { Button, Field, Notice } from "@/components/ui";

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
};

type ProviderOption = { id: string; name: string };

type Props = {
  providers: readonly ProviderOption[];
  busy: boolean;
  error: string | null;
  onCreateProvider: (draft: RegisterProviderDraft) => void | Promise<void>;
  onCreateService: (draft: RegisterServiceDraft) => void | Promise<void>;
  onCancel: () => void;
};

const DEFAULT_NETWORK = "eip155:84532";
const DEFAULT_PAY_TO = "0x00000000000000000000000000000000000000a1";

/** Forms to register a provider or attach a paid service — uses live catalog write APIs. */
export function RegisterCatalogPanel({
  providers,
  busy,
  error,
  onCreateProvider,
  onCreateService,
  onCancel,
}: Props) {
  const [tab, setTab] = useState<"provider" | "service">(
    providers.length > 0 ? "service" : "provider",
  );
  const [providerName, setProviderName] = useState("");
  const [verified, setVerified] = useState(true);
  const [providerId, setProviderId] = useState(providers[0]?.id ?? "");
  const [externalKey, setExternalKey] = useState("");
  const [serviceName, setServiceName] = useState("");
  const [payTo, setPayTo] = useState(DEFAULT_PAY_TO);
  const [network, setNetwork] = useState(DEFAULT_NETWORK);
  const [category, setCategory] = useState("data");

  const submitProvider = (event: FormEvent) => {
    event.preventDefault();
    void onCreateProvider({ name: providerName.trim(), verified });
  };

  const submitService = (event: FormEvent) => {
    event.preventDefault();
    void onCreateService({
      providerId,
      externalKey: externalKey.trim(),
      name: serviceName.trim(),
      payTo: payTo.trim(),
      network: network.trim(),
      category: category.trim(),
    });
  };

  return (
    <div className="space-y-4 rounded-[1.35rem] border border-ink/5 bg-white/70 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full bg-brand-ice p-1 text-sm font-semibold">
          <button
            type="button"
            className={`rounded-full px-3.5 py-1.5 ${tab === "provider" ? "bg-white text-brand-indigo shadow-sm" : "text-brand-muted"}`}
            onClick={() => setTab("provider")}
          >
            New provider
          </button>
          <button
            type="button"
            className={`rounded-full px-3.5 py-1.5 ${tab === "service" ? "bg-white text-brand-indigo shadow-sm" : "text-brand-muted"}`}
            onClick={() => setTab("service")}
            disabled={providers.length === 0}
          >
            New service
          </button>
        </div>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>

      {error ? <Notice tone="warning">{error}</Notice> : null}

      {tab === "provider" ? (
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={submitProvider}>
          <Field
            label="Provider name"
            value={providerName}
            onChange={(e) => setProviderName(e.target.value)}
            required
            maxLength={80}
            placeholder="Orbital Search"
            disabled={busy}
          />
          <label className="flex items-end gap-2 pb-2 text-sm">
            <input
              type="checkbox"
              checked={verified}
              onChange={(e) => setVerified(e.target.checked)}
              disabled={busy}
              className="h-4 w-4 rounded border-ink/20"
            />
            Mark verified (affects preflight trust checks)
          </label>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={busy || providerName.trim().length < 2}>
              {busy ? "Saving…" : "Register provider"}
            </Button>
          </div>
        </form>
      ) : (
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={submitService}>
          <div className="grid gap-1.5">
            <label className="text-sm font-semibold" htmlFor="reg-provider">
              Provider
            </label>
            <select
              id="reg-provider"
              className="ui-field min-h-11 w-full rounded-xl border border-transparent bg-white/70 px-3.5 text-sm"
              value={providerId}
              onChange={(e) => setProviderId(e.target.value)}
              disabled={busy || providers.length === 0}
              required
            >
              {providers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <Field
            label="External key"
            value={externalKey}
            onChange={(e) => setExternalKey(e.target.value)}
            required
            hint="Stable id used as paymentRequest.providerId"
            placeholder="prov_orbital_search"
            disabled={busy}
          />
          <Field
            label="Service name"
            value={serviceName}
            onChange={(e) => setServiceName(e.target.value)}
            required
            placeholder="Deep search"
            disabled={busy}
          />
          <Field
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="data"
            disabled={busy}
          />
          <Field
            label="Pay-to address"
            value={payTo}
            onChange={(e) => setPayTo(e.target.value)}
            required
            className="font-mono text-xs sm:col-span-2"
            disabled={busy}
          />
          <Field
            label="Network"
            value={network}
            onChange={(e) => setNetwork(e.target.value)}
            required
            hint="CAIP-2 id, e.g. eip155:84532"
            disabled={busy}
          />
          <div className="flex items-end">
            <Button
              type="submit"
              disabled={
                busy ||
                !providerId ||
                externalKey.trim().length < 2 ||
                serviceName.trim().length < 2 ||
                payTo.trim().length < 8
              }
            >
              {busy ? "Saving…" : "Add service"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
