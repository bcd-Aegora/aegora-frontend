"use client";

import { type FormEvent, useRef, useState } from "react";
import { Button, Field, Notice } from "@/components/ui";
import { buildServicePatch, type ServicePatch } from "./servicePatch";
import type { Service } from "./types";
import { validateServiceEdit, type ServiceEditErrors } from "./validateServiceDraft";

export type SaveDetailsResult = { ok: true } | { ok: false; text: string };

type Props = {
  service: Service;
  onSave: (service: Service, patch: ServicePatch) => Promise<SaveDetailsResult>;
  onCancel: () => void;
};

/** Edit the name and category only. The fixed fields are shown read-only so it is clear why they cannot change. */
export function ServiceEditForm({ service, onSave, onCancel }: Props) {
  const [name, setName] = useState(service.name);
  const [category, setCategory] = useState(service.categoryRaw ?? "");
  const [errors, setErrors] = useState<ServiceEditErrors>({});
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const inFlight = useRef(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (inFlight.current) return;
    setFailure(null);
    const found = validateServiceEdit({ name, category });
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const patch = buildServicePatch(service, { name, category });
    if (!patch) {
      setFailure("Nothing changed.");
      return;
    }
    inFlight.current = true;
    setSaving(true);
    try {
      const result = await onSave(service, patch);
      if (!result.ok) setFailure(result.text);
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  };

  return (
    <form className="space-y-4 rounded-2xl bg-white p-5 shadow-[0_1px_2px_#192b7814]" onSubmit={submit} noValidate>
      <h3 className="font-display text-base font-semibold">Edit details</h3>
      {failure ? <Notice tone="warning">{failure}</Notice> : null}
      <Field label="Service name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
      <Field label="Category" value={category} onChange={(e) => setCategory(e.target.value)} error={errors.category} />
      <dl className="space-y-1 text-sm">
        <div className="flex gap-2">
          <dt className="w-28 shrink-0 text-brand-muted">External key</dt>
          <dd className="font-mono text-xs break-all">{service.externalKey}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="w-28 shrink-0 text-brand-muted">Network</dt>
          <dd>{service.network}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="w-28 shrink-0 text-brand-muted">Pay-to address</dt>
          <dd className="font-mono text-xs break-all">{service.payTo}</dd>
        </div>
      </dl>
      <p className="text-sm text-brand-muted">
        To change the pay-to address, pause this service and register a new one. Editing here cannot move where
        payments settle.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save details"}
        </Button>
        <Button variant="secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
