"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ApiClient, ApiClientError } from "@/lib/api/client";
import type { ApiApproverSet, ApiReplaceApproversResult } from "@/lib/api/types";
import { WorkspacePermissions, can } from "@/lib/auth/permissions";
import type { Session } from "@/lib/auth/types";
import {
  MAX_APPROVERS,
  approvalRule,
  approverChanges,
  describeChainSync,
  parseApproverAddresses,
  parseThreshold,
} from "./approverSet";

type Props = {
  session: Session;
};

type LoadState =
  | { status: "loading" }
  | { status: "ready"; set: ApiApproverSet }
  | { status: "denied" }
  | { status: "failed"; message: string; reference: string | null };

const TEXTAREA_CLASS =
  "ui-field w-full rounded-xl border min-h-28 px-4 py-3 font-mono text-sm text-ink outline-none transition border-[var(--field-border)] bg-[var(--surface)] caret-brand-indigo placeholder:text-brand-muted hover:border-brand-indigo focus:border-brand-indigo focus:shadow-[0_0_0_3px_#5267ba33] read-only:bg-brand-pearl";

function loadFailure(error: unknown): LoadState {
  if (error instanceof ApiClientError && error.status === 403) {
    return { status: "denied" };
  }
  if (error instanceof ApiClientError) {
    return { status: "failed", message: error.message, reference: error.correlationId };
  }
  return { status: "failed", message: "Could not load the approvers. Check the connection and try again.", reference: null };
}

function saveFailure(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.status === 403 ? "Only workspace owners can change REVIEW approvers." : error.message;
  }
  return "Could not save the approvers. Check the connection and try again.";
}

/**
 * What saving the current form would do, or null while the form is incomplete. Computed here only
 * to show the owner the consequence before they save; the API validates and decides on save.
 */
function buildPreview(addresses: string, threshold: string, current: readonly string[]) {
  const parsed = parseApproverAddresses(addresses);
  if (!parsed.ok) return null;
  const count = parseThreshold(threshold, parsed.addresses.length);
  if (!count.ok) return null;
  return {
    rule: approvalRule(count.threshold, parsed.addresses.length),
    ...approverChanges(current, parsed.addresses),
  };
}

export function ApproverPanel({ session }: Props) {
  const api = useMemo(() => new ApiClient({ workspaceId: session.workspaceId }), [session.workspaceId]);
  const canManage = can(session.role, WorkspacePermissions.APPROVERS_MANAGE);
  const configured = api.isConfigured();

  const [load, setLoad] = useState<LoadState>({ status: "loading" });
  const [addresses, setAddresses] = useState("");
  const [threshold, setThreshold] = useState("1");
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState<ApiReplaceApproversResult | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [pending, startTransition] = useTransition();

  // Only owners may read the set. Other roles never reach the API from this panel.
  useEffect(() => {
    if (!configured || !canManage) return;
    let active = true;
    void api.getApproverSet().then(
      (set) => {
        if (!active) return;
        setLoad({ status: "ready", set });
        setAddresses(set.approvers.join("\n"));
        setThreshold(String(set.threshold ?? 1));
      },
      (error: unknown) => {
        if (active) setLoad(loadFailure(error));
      },
    );
    return () => {
      active = false;
    };
  }, [api, configured, canManage, attempt]);

  const currentSet = load.status === "ready" ? load.set : null;
  const current = currentSet?.approvers ?? [];
  const currentRule =
    currentSet && currentSet.threshold !== null && currentSet.approvers.length > 0
      ? approvalRule(currentSet.threshold, currentSet.approvers.length)
      : null;
  const preview = buildPreview(addresses, threshold, current);
  const formReady = load.status === "ready";
  const savedCopy = saved?.chainSync ? describeChainSync(saved.chainSync.status) : null;

  const onSave = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setSaved(null);

    const parsed = parseApproverAddresses(addresses);
    if (!parsed.ok) {
      setFormError(parsed.error);
      return;
    }
    const parsedThreshold = parseThreshold(threshold, parsed.addresses.length);
    if (!parsedThreshold.ok) {
      setFormError(parsedThreshold.error);
      return;
    }

    startTransition(async () => {
      try {
        const result = await api.replaceApproverSet({
          approvers: parsed.addresses,
          threshold: parsedThreshold.threshold,
        });
        setSaved(result);
        setLoad({ status: "ready", set: result });
        // Show the stored form (checksummed, sorted) rather than what was typed.
        setAddresses(result.approvers.join("\n"));
        setThreshold(String(result.threshold ?? parsedThreshold.threshold));
      } catch (error) {
        setFormError(saveFailure(error));
      }
    });
  };

  const header = (
    <div className="flex flex-wrap items-center gap-2">
      <h2 id="approvers-title" className="font-display text-lg font-semibold tracking-tight">
        REVIEW approvers
      </h2>
      <StatusBadge tone={canManage ? "success" : "neutral"}>{canManage ? "You can edit" : "Owner only"}</StatusBadge>
    </div>
  );

  if (!configured) {
    return (
      <section aria-labelledby="approvers-title" className="glass-thin rounded-2xl px-5 py-4 sm:px-6">
        {header}
        <Notice tone="warning" className="mt-4 !shadow-none">
          The API is not configured, so REVIEW approvers cannot load.
        </Notice>
      </section>
    );
  }

  if (!canManage) {
    return (
      <section aria-labelledby="approvers-title" className="glass-thin rounded-2xl px-5 py-4 sm:px-6">
        {header}
        <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-brand-muted">
          Approvers are the people whose signatures let a payment held for review settle. Only workspace owners can
          see or change them.
        </p>
        <p className="mt-4 text-sm text-brand-muted">Ask a workspace owner if this set needs to change.</p>
      </section>
    );
  }

  const form = (
    <form className="mt-5 grid gap-3 border-t border-brand-indigo/10 pt-5" onSubmit={onSave} noValidate>
      <div className="grid gap-1.5">
        <label htmlFor="approver-addresses" className="text-sm font-semibold text-ink">
          Approver addresses
        </label>
        <textarea
          id="approver-addresses"
          name="approvers"
          rows={4}
          spellCheck={false}
          autoComplete="off"
          placeholder="0x…"
          aria-describedby="approver-addresses-hint"
          className={TEXTAREA_CLASS}
          value={addresses}
          onChange={(event) => setAddresses(event.target.value)}
          readOnly={pending || !formReady}
        />
        <p id="approver-addresses-hint" className="text-xs text-brand-muted">
          One per line or separated by commas. Up to {MAX_APPROVERS}. The server checks each address again on save.
        </p>
      </div>

      <Field
        appearance="outlined"
        label="Signatures required"
        name="threshold"
        type="number"
        inputMode="numeric"
        min={1}
        max={MAX_APPROVERS}
        step={1}
        hint="A whole number from 1 to the number of approvers."
        value={threshold}
        onChange={(event) => setThreshold(event.target.value)}
        readOnly={pending || !formReady}
      />

      {preview ? (
        <div className="rounded-xl bg-[color-mix(in_srgb,var(--brand-indigo)_5%,white)] p-3 text-sm">
          <p className="font-semibold text-ink">{preview.rule}</p>
          <p className="mt-1 text-brand-muted">
            Saving adds {preview.added} and removes {preview.removed}.
          </p>
        </div>
      ) : null}

      {formError ? (
        <Notice tone="danger" className="!bg-bad-soft !shadow-none">
          {formError}
        </Notice>
      ) : null}

      <Button type="submit" disabled={pending || !formReady} className="min-h-11 justify-self-start">
        {pending ? "Saving…" : "Save approvers"}
      </Button>
    </form>
  );

  return (
    <section aria-labelledby="approvers-title" className="glass-thin rounded-2xl px-5 py-4 sm:px-6">
      {header}
      <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-brand-muted">
        These people sign off payments held for review. Saving replaces the whole list, so anyone you leave out stops
        counting as an approver.
      </p>

      <div className="mt-4 grid gap-3">
        {load.status === "loading" ? <p className="text-sm text-brand-muted">Loading approvers…</p> : null}

        {load.status === "denied" ? (
          <Notice tone="danger" className="!bg-bad-soft !shadow-none">
            Only workspace owners can see or change REVIEW approvers.
          </Notice>
        ) : null}

        {load.status === "failed" ? (
          <div className="grid gap-3">
            <Notice tone="danger" className="!bg-bad-soft !shadow-none">
              <p>{load.message}</p>
              {load.reference ? <p className="mt-1 text-xs">Reference: {load.reference}</p> : null}
            </Notice>
            <Button
              type="button"
              variant="secondary"
              className="!min-h-10 justify-self-start"
              onClick={() => {
                setLoad({ status: "loading" });
                setAttempt((count) => count + 1);
              }}
            >
              Try again
            </Button>
          </div>
        ) : null}

        {currentSet && currentSet.approvers.length === 0 ? (
          <p className="text-sm text-brand-muted">No approvers yet. Add the people who may approve held payments.</p>
        ) : null}

        {currentRule ? <p className="text-sm font-semibold text-ink">{currentRule}</p> : null}
        {currentSet && currentSet.approvers.length > 0 ? (
          <ul className="divide-y divide-brand-indigo/10">
            {currentSet.approvers.map((address) => (
              <li key={address} className="break-all py-2 font-mono text-sm text-ink">
                {address}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {saved ? (
        <Notice tone={savedCopy?.tone ?? "success"} className="mt-5 !shadow-none">
          <p className="font-semibold">{savedCopy ? `Saved. ${savedCopy.title}.` : "Saved."}</p>
          {savedCopy ? <p className="mt-1">{savedCopy.body}</p> : null}
        </Notice>
      ) : null}

      {load.status === "denied" ? null : form}
    </section>
  );
}
