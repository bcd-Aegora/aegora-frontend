"use client";

import { useEffect, useState } from "react";
import {
  Button,
  Drawer,
  Notice,
  Timeline,
  type TimelineStep,
} from "@/components/ui";
import type { ApiClient } from "@/lib/api/client";
import { describeApiError } from "@/lib/api/describeApiError";
import { formatAmount, formatUtc } from "@/lib/format";
import { mapAuditTimeline } from "../transactions/mapAuditTimeline";
import { preflightSummary } from "./preflightSummary";
import type { ApprovalRequest } from "./types";
import { REASON_COPY } from "@/lib/domain/decision";

type AuditState =
  | { status: "loading" }
  | { status: "ready"; steps: TimelineStep[] }
  | { status: "failed"; message: string };

export function ApprovalAuditDrawer({
  item,
  api,
  onClose,
}: {
  item: ApprovalRequest;
  api: ApiClient;
  onClose: () => void;
}) {
  const [state, setState] = useState<AuditState>({
    status: "loading",
  });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;

    api.getAuditTimeline(item.transactionId)
      .then((timeline) => {
        if (cancelled) return;

        const readableTimeline = {
          ...timeline,
          steps: timeline.steps.map((step) => {
            if (step.id === "request") {
              return {
                ...step,
                summary: `${formatAmount(item.amount, item.asset)} requested from ${item.providerName} on ${item.network}.`,
              };
            }

            if (step.id === "preflight" && item.reasonCodes.length > 0) {
              return {
                ...step,
                summary: preflightSummary(
                  step.summary,
                  item.reasonCodes.map((code) => REASON_COPY[code] ?? code),
                ),
              };
            }

            return step;
          }),
        };

        const steps = mapAuditTimeline(readableTimeline).filter(
          (step): step is TimelineStep => "title" in step,
        );

        setState({ status: "ready", steps });
      })
      .catch((error) => {
        if (cancelled) return;

        const failure = describeApiError(error, {
          mode: "loading",
          subject: "audit trail",
        });

        setState({
          status: "failed",
          message: failure.text,
        });
      });

    return () => {
      cancelled = true;
    };
  }, [api, item, retry]);

  return (
    <Drawer
      label="Approval audit trail"
      onRequestClose={onClose}
      onClosed={onClose}
      width="lg"
    >
      <div className="space-y-6 p-5 sm:p-7">
        <header>
          <p className="text-sm font-semibold text-brand-muted">
            Audit trail
          </p>
          <h2 className="mt-2 font-display text-xl font-semibold">
            {item.agentName} → {item.providerName}
          </h2>
          <p className="text-sm text-brand-muted">
            {formatAmount(item.amount, item.asset)}
            {" · "}Policy v{item.policyVersion}
          </p>
        </header>

        <section className="space-y-2 rounded-2xl border border-ink/10 p-4 text-sm">
          <p><strong>Status:</strong> {item.status}</p>
          <p><strong>Network:</strong> {item.network}</p>
          {item.decidedBy && (
            <p><strong>Decided by:</strong> {item.decidedBy}</p>
          )}
          {item.decidedAt && (
            <p>
              <strong>Decided at:</strong>{" "}
              {formatUtc(item.decidedAt)}
            </p>
          )}
          {item.decisionNote && (
            <p><strong>Reason:</strong> {item.decisionNote}</p>
          )}
        </section>

        <section aria-label="Audit timeline" className="space-y-3">
          <h3 className="font-display font-semibold">
            Audit timeline
          </h3>

          {state.status === "loading" && (
            <p role="status" className="text-sm text-brand-muted">
              Loading audit trail…
            </p>
          )}

          {state.status === "failed" && (
            <>
              <Notice tone="warning">{state.message}</Notice>
              <Button
                variant="secondary"
                onClick={() => {
                  setState({ status: "loading" });
                  setRetry((value) => value + 1);
                }}
              >
                Try again
              </Button>
            </>
          )}

          {state.status === "ready" && (
            state.steps.length > 0 ? (
              <Timeline
                label="Approval audit timeline"
                steps={state.steps}
              />
            ) : (
              <p className="text-sm text-brand-muted">
                No audit events recorded yet.
              </p>
            )
          )}
        </section>

        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      </div>
    </Drawer>
  );
}
