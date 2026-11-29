"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Notice } from "@/components/ui";
import type { ApiClient } from "@/lib/api/client";
import { describeApiError, type ApiFailure } from "@/lib/api/describeApiError";
import type { ApiServiceHistoryEvent } from "@/lib/api/types";
import { describeHistoryEvent, formatHistoryTime } from "./serviceHistory";

type State =
  | { kind: "loading" }
  | { kind: "ready"; events: ApiServiceHistoryEvent[] }
  | { kind: "failed"; failure: ApiFailure };

/** Who registered, edited, paused or resumed a service, newest first. Reloads when `reloadKey` changes. */
export function ServiceHistory({ api, serviceId, reloadKey }: { api: ApiClient; serviceId: string; reloadKey: number }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [retry, setRetry] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const events = await api.getServiceHistory(serviceId);
        if (!cancelled) setState({ kind: "ready", events });
      } catch (error) {
        if (!cancelled) {
          setState({ kind: "failed", failure: describeApiError(error, { mode: "loading", subject: "service history" }) });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, serviceId, reloadKey, retry]);

  return (
    <section aria-labelledby={`history-${serviceId}`} className="space-y-3">
      <h3
        ref={heading}
        tabIndex={-1}
        id={`history-${serviceId}`}
        className="font-display text-lg font-bold text-brand-indigo outline-none"
      >
        History
      </h3>
      {state.kind === "loading" ? (
        <p role="status" className="text-sm text-brand-muted">
          Loading history…
        </p>
      ) : null}
      {state.kind === "failed" ? (
        <Notice tone={state.failure.tone}>
          {state.failure.text}{" "}
          {state.failure.retryable ? (
            <Button
              variant="secondary"
              onClick={() => {
                heading.current?.focus();
                setState({ kind: "loading" });
                setRetry((n) => n + 1);
              }}
            >
              Retry
            </Button>
          ) : null}
        </Notice>
      ) : null}
      {state.kind === "ready" && state.events.length === 0 ? (
        <p className="text-sm text-brand-muted">No history recorded yet. Changes made from now on will appear here.</p>
      ) : null}
      {state.kind === "ready" && state.events.length > 0 ? (
        <ol className="divide-y divide-ink/5">
          {state.events.map((event) => {
            const line = describeHistoryEvent(event);
            return (
              <li key={event.id} className="py-3 text-sm">
                <p className="font-semibold">{line.title}</p>
                {line.details.map((detail) => (
                  <p key={detail}>{detail}</p>
                ))}
                <p className="text-brand-muted">
                  by {event.actorSubject} · <time dateTime={event.createdAt}>{formatHistoryTime(event.createdAt)}</time>
                </p>
              </li>
            );
          })}
        </ol>
      ) : null}
    </section>
  );
}
