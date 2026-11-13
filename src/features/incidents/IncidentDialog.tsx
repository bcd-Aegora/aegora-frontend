"use client";

import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { Button, Notice } from "@/components/ui";
import { ApiClient } from "@/lib/api/client";
import type { ApiFailure } from "@/lib/api/describeApiError";
import { clearIncidentAction, openIncidentAction, type IncidentApi } from "./incidentActions";
import { asSentence, clearConsequences, dialogCopy, openConsequences, SUMMARY_MAX } from "./incidentRules";
import { upsertIncident } from "./incidentsStore";
import type { Incident, IncidentScope } from "./types";

/** `null` in demo mode, so actions stay in this tab and say so. */
export function useIncidentApi(workspaceId: string): IncidentApi | null {
  return useMemo(() => {
    const client = new ApiClient({ workspaceId });
    return client.isConfigured() ? client : null;
  }, [workspaceId]);
}

type Props = {
  mode: "open" | "clear";
  scope: IncidentScope;
  /** Required when mode is "clear". */
  incident?: Incident;
  api: IncidentApi | null;
  onClose: () => void;
};

export function IncidentDialog({ mode, scope, incident, api, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const mounted = useRef(false);
  const [summary, setSummary] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [failure, setFailure] = useState<ApiFailure | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const titleId = useId();
  const reasonId = useId();
  const errorId = useId();
  const copy = dialogCopy(mode, scope);
  const lines = mode === "open" ? openConsequences(scope) : clearConsequences(scope);

  useEffect(() => {
    const dialog = ref.current;
    mounted.current = true;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      // Unmount closes the dialog natively; do not echo that back to the parent.
      mounted.current = false;
      dialog?.close();
    };
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setFailure(null);
    const result =
      mode === "open"
        ? await openIncidentAction({ api, scope, summary })
        : incident
          ? await clearIncidentAction({ api, incident })
          : null;
    setSubmitting(false);
    if (!result) return;
    if (result.ok) {
      upsertIncident(result.incident);
      onClose();
      return;
    }
    if (result.field) setFieldError(result.failure.text);
    else setFailure(result.failure);
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!submitting) onClose();
      }}
      onClose={() => {
        // Safety net: a browser-performed close must always reset the parent's open state.
        // StrictMode's effect re-run reopens the dialog before the first close event fires; ignore that stale event.
        if (mounted.current && !ref.current?.open) onClose();
      }}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-xl bg-white p-5 text-ink shadow-xl backdrop:bg-[#121f5c66] sm:p-6"
    >
      <form onSubmit={submit} className="space-y-4">
        <h2 id={titleId} className="font-display text-xl font-semibold tracking-tight">
          {copy.title}
        </h2>
        <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed">
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>

        {mode === "open" ? (
          <div className="space-y-1.5">
            <label htmlFor={reasonId} className="block text-sm font-semibold">
              Reason
            </label>
            <textarea
              id={reasonId}
              autoFocus
              rows={3}
              maxLength={SUMMARY_MAX + 20}
              value={summary}
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={fieldError ? errorId : undefined}
              onChange={(event) => {
                setSummary(event.target.value);
                if (fieldError) setFieldError(null);
              }}
              className="w-full rounded-lg border border-ink/15 px-3 py-2 text-base focus:border-brand-indigo sm:text-sm"
              placeholder="What happened, e.g. provider outage on Orbital Search"
            />
            {fieldError ? (
              <p id={errorId} className="text-sm text-bad-ink">
                {fieldError}
              </p>
            ) : null}
          </div>
        ) : incident ? (
          <p className="rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad-ink">
            {scope.kind === "agent" ? "Frozen for" : "Stopped for"}: {asSentence(incident.summary)}
          </p>
        ) : null}

        {api === null ? (
          <p className="text-xs text-brand-muted">Demo session: this is kept in this browser tab only. No API call is made.</p>
        ) : null}

        <div aria-live="polite">{failure ? <Notice tone={failure.tone}>{failure.text}</Notice> : null}</div>

        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" autoFocus={mode === "clear"} disabled={submitting} onClick={onClose}>
            {copy.cancel}
          </Button>
          <Button type="submit" variant={mode === "open" ? "dangerSolid" : "primary"} disabled={submitting}>
            {submitting ? "Saving…" : copy.confirm}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
