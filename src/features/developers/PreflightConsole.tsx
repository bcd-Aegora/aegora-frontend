"use client";

import { useEffect, useRef, useState } from "react";
import {
  Button,
  ButtonLink,
  DecisionBadge,
  Field,
  Notice,
  SectionHeading,
  SelectField,
  Stepper,
} from "@/components/ui";
import { amountBaseUnitsHint } from "./amountHint";
import { describePreflightError } from "./describePreflightError";
import { IdempotencyKeyReadout } from "./IdempotencyKeyReadout";
import { ApiClientError, type ApiClient } from "@/lib/api/client";
import type { ApiAgent, ApiPaidService, ApiPreflightResult } from "@/lib/api/types";
import { DECISION_META, REASON_COPY } from "@/lib/domain/decision";
import {
  buildPreflightRequest,
  type PreflightBody,
  type PreflightFieldErrors,
  type PreflightForm,
} from "./buildPreflightRequest";
import type { Loaded } from "./loaded";
import { PREFLIGHT_STEPS, preflightStep } from "./preflightStep";
import { effectiveId, isSelectable } from "./selectable";
import { SettleNow } from "./SettleNow";
import { VaultCoverageNote } from "./VaultCoverageNote";
import { shouldRotateKey } from "./shouldRotateKey";

type Result =
  | { status: "idle" }
  | { status: "sending"; request: PreflightBody }
  | { status: "done"; request: PreflightBody; response: ApiPreflightResult }
  | {
      status: "failed";
      request: PreflightBody;
      message: string;
      apiError: { status: number; code: string; message: string; correlationId: string } | null;
      keyKept: boolean;
    };

type FormState = Omit<PreflightForm, "agentId">;

const REASON_LOOKUP: Record<string, string | undefined> = REASON_COPY;

function newKey(): string {
  return `pf_${crypto.randomUUID()}`;
}

function statusSuffix(status: string): string {
  if (status === "PAUSED") return " (paused)";
  if (status === "REVOKED") return " (revoked)";
  return "";
}

export function PreflightConsole({
  api,
  live,
  canReadApprovals,
  canSettle,
  agents,
  services,
  agentId,
  onAgentChange,
}: {
  api: ApiClient;
  live: boolean;
  canReadApprovals: boolean;
  /** UX only (payments:execute): the backend decides. */
  canSettle: boolean;
  agents: Loaded<ApiAgent>;
  /**
   * Preflight and settlement name the payee by service external key: settlement resolves it to the
   * service's payTo address. A provider id passes preflight but has no payTo, so it cannot settle.
   */
  services: Loaded<ApiPaidService>;
  agentId: string;
  onAgentChange: (id: string) => void;
}) {
  const [fields, setFields] = useState<FormState>({
    providerId: "",
    amountBaseUnits: "50000",
    asset: "USDC",
    network: "eip155:84532",
    category: "data",
    orderId: "",
  });
  const [errors, setErrors] = useState<PreflightFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [key, setKey] = useState("");
  const [sending, setSending] = useState(false);
  const [settledId, setSettledId] = useState<string | null>(null);
  const [result, setResult] = useState<Result>({ status: "idle" });
  const inFlight = useRef(false);

  // The key is random, so it is generated after mount to keep server and client markup identical.
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setKey(newKey());
    });
    return () => {
      cancelled = true;
    };
  }, []);

  function setField<K extends keyof FormState>(name: K, value: FormState[K]) {
    setFields((f) => ({ ...f, [name]: value }));
  }

  const noServices = services.status === "ready" && services.items.length === 0;
  const listFailed = agents.status === "failed" || services.status === "failed";
  const noAgents = agents.status === "ready" && agents.items.length === 0;
  // fields.providerId holds the chosen service's id; the request carries its external key.
  const serviceId = services.status === "ready" ? effectiveId(services.items, fields.providerId) : "";
  const service = services.status === "ready" ? services.items.find((s) => s.id === serviceId) : undefined;
  const canSend =
    agents.status === "ready" &&
    services.status === "ready" &&
    isSelectable(agents.items, agentId) &&
    isSelectable(services.items, serviceId) &&
    key !== "" &&
    !sending;

  const step = preflightStep(
    result.status === "done"
      ? {
          status: "done",
          decision: result.response.decision,
          settled: settledId === result.response.requestId,
        }
      : { status: result.status },
  );

  async function send() {
    if (inFlight.current) return;
    if (key === "") {
      setFormError("The request key is not ready yet. Try again in a moment.");
      return;
    }
    const built = buildPreflightRequest({ ...fields, providerId: service?.externalKey ?? "", agentId }, key);
    if (!built.ok) {
      setErrors(built.errors);
      setFormError(null);
      return;
    }
    setErrors({});
    setFormError(null);
    inFlight.current = true;
    setSending(true);
    let failure: unknown = null;
    const request = built.body;
    setResult({ status: "sending", request });
    try {
      const response = await api.preflight(request);
      setResult({ status: "done", request, response });
    } catch (error) {
      failure = error;
      setResult({
        status: "failed",
        request,
        message: describePreflightError(error),
        apiError:
          error instanceof ApiClientError
            ? { status: error.status, code: error.code, message: error.message, correlationId: error.correlationId }
            : null,
        keyKept: !shouldRotateKey(error),
      });
    } finally {
      inFlight.current = false;
      setSending(false);
      // Rotate after an answer or a definite rejection. After an uncertain failure keep the key so a retry cannot duplicate.
      if (shouldRotateKey(failure)) setKey(newKey());
    }
  }

  return (
    <section aria-label="Preflight console" className="space-y-4">
      <SectionHeading
        title="Preflight console"
        hint="Send a real request for this workspace and read the decision before anything settles."
      />

      {!live ? (
        <Notice tone="info">
          Demo mode. Connect the Aegora API to send real requests. No simulated responses are shown.
        </Notice>
      ) : (
        <Notice tone="warning">
          Send creates a real payment request in this workspace. A REVIEW result appears in Approvals.
        </Notice>
      )}

      {live && canSettle ? (
        <Stepper label="Payment progress" steps={PREFLIGHT_STEPS} current={step} columns="sm:grid-cols-3" />
      ) : null}

      {live ? (
        <div className="glass-strong rounded-2xl p-4 sm:p-6">
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <SelectField
              label="Agent to send as"
              value={agentId}
              onChange={(e) => onAgentChange(e.target.value)}
              error={errors.agentId}
              disabled={agents.status !== "ready"}
            >
              <option value="">Choose an agent</option>
              {agents.status === "ready"
                ? agents.items.map((agent) => (
                    <option key={agent.id} value={agent.id} disabled={agent.status !== "ACTIVE"}>
                      {agent.name} ({agent.id})
                      {statusSuffix(agent.status)}
                    </option>
                  ))
                : null}
            </SelectField>
            <SelectField
              label="Service"
              value={serviceId}
              onChange={(e) => {
                const chosen = services.status === "ready" ? services.items.find((s) => s.id === e.target.value) : undefined;
                setFields((f) => ({ ...f, providerId: e.target.value, network: chosen?.network ?? f.network }));
              }}
              error={errors.providerId}
              disabled={services.status !== "ready"}
            >
              <option value="">Choose a service</option>
              {services.status === "ready"
                ? services.items.map((s) => (
                    <option key={s.id} value={s.id} disabled={s.status !== "ACTIVE"}>
                      {s.name} ({s.externalKey})
                      {statusSuffix(s.status)}
                    </option>
                  ))
                : null}
            </SelectField>
            <Field
              label="Amount (base units)"
              hint={amountBaseUnitsHint(fields.amountBaseUnits, fields.asset)}
              inputMode="numeric"
              value={fields.amountBaseUnits}
              onChange={(e) => setField("amountBaseUnits", e.target.value)}
              error={errors.amountBaseUnits}
            />
            <Field
              label="Asset"
              value={fields.asset}
              onChange={(e) => setField("asset", e.target.value)}
              error={errors.asset}
            />
            <Field
              label="Network"
              value={fields.network}
              onChange={(e) => setField("network", e.target.value)}
              error={errors.network}
            />
            <Field
              label="Category (optional)"
              value={fields.category}
              onChange={(e) => setField("category", e.target.value)}
              error={errors.category}
            />
            <div className="sm:col-span-2">
              <Field
                label="Order ID (optional)"
                hint="Your ID for this purchase. The same provider and order ID cannot be paid twice."
                value={fields.orderId}
                onChange={(e) => setField("orderId", e.target.value)}
                error={errors.orderId}
              />
            </div>
            <div className="sm:col-span-2">
              <IdempotencyKeyReadout value={key} onNewKey={() => setKey(newKey())} disabled={sending} />
            </div>
            {noAgents ? (
              <div className="glass-thin flex flex-wrap items-center justify-between gap-3 rounded-xl p-3 text-sm sm:col-span-2">
                <p>No agents yet.</p>
                <ButtonLink href="/agents" variant="secondary">
                  Create an agent
                </ButtonLink>
              </div>
            ) : null}
            {noServices ? (
              <p className="text-sm text-brand-muted sm:col-span-2">
                No services yet. Settlement pays the service&apos;s payTo address.{" "}
                <ButtonLink href="/services" variant="link">
                  Open the service catalog
                </ButtonLink>
              </p>
            ) : null}
            {listFailed ? (
              <p className="text-sm text-brand-muted sm:col-span-2">
                Send is off until the agent and service lists load. See the message above.
              </p>
            ) : null}
            {formError ? (
              <p role="alert" className="text-sm font-semibold text-bad-ink sm:col-span-2">
                {formError}
              </p>
            ) : null}
            <div className="sm:col-span-2">
              <Button type="submit" disabled={!canSend}>
                {sending ? "Sending…" : "Send preflight"}
              </Button>
            </div>
          </form>
        </div>
      ) : null}

      {live && result.status !== "idle" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="glass min-w-0 space-y-3 rounded-2xl p-4 sm:p-5">
            <h3 className="font-display text-base font-semibold tracking-tight">Decision</h3>
            {result.status === "sending" ? (
              <p role="status" className="text-sm text-brand-muted">
                Sending…
              </p>
            ) : result.status === "failed" ? (
              <div className="space-y-3">
                <Notice tone="danger">
                  <p>{result.message}</p>
                  {result.apiError ? null : <p>No response was received.</p>}
                  {result.keyKept ? (
                    <p>Sending again reuses the same key, so it cannot create a duplicate request.</p>
                  ) : null}
                </Notice>
                {result.apiError ? (
                  <details className="group">
                    <summary className="cursor-pointer text-sm font-semibold text-brand-indigo">
                      Error payload
                    </summary>
                    <pre className="mt-2 overflow-x-auto rounded-xl border border-ink/10 bg-white p-3 text-xs">
                      <code className="font-mono">{JSON.stringify({ error: result.apiError }, null, 2)}</code>
                    </pre>
                  </details>
                ) : null}
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <DecisionBadge decision={result.response.decision} />
                  <p className="text-sm text-brand-muted">
                    {DECISION_META[result.response.decision].summary}
                  </p>
                </div>
                {result.response.reasonCodes.length > 0 ? (
                  <ul className="space-y-2">
                    {result.response.reasonCodes.map((code) => (
                      <li key={code} className="text-sm leading-snug text-ink">
                        <span>{REASON_LOOKUP[code] ?? code}</span>
                        <span className="mt-0.5 block font-mono text-xs text-brand-muted">{code}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-brand-muted">No reason codes on this response.</p>
                )}
                {result.response.approvalId && !canReadApprovals ? (
                  <p className="text-sm">
                    A reviewer must decide this in Approvals. Approval id:{" "}
                    <code className="font-mono text-xs">{result.response.approvalId}</code>
                  </p>
                ) : null}
                {result.response.decision === "ALLOW" ? (
                  <VaultCoverageNote
                    key={`vault-${result.response.requestId}`}
                    api={api}
                    agentId={result.request.agentId}
                    asset={result.request.asset}
                    amountBaseUnits={result.request.amountBaseUnits}
                  />
                ) : null}
                {result.response.decision === "ALLOW" && canSettle ? (
                  <SettleNow
                    key={result.response.requestId}
                    api={api}
                    onSettled={() => setSettledId(result.response.requestId)}
                    oneStep
                    paymentRequestId={result.response.requestId}
                    amountBaseUnits={result.request.amountBaseUnits}
                    asset={result.request.asset}
                    network={result.request.network}
                    providerName={
                      (services.status === "ready"
                        ? services.items.find((s) => s.externalKey === result.request.providerId)?.name
                        : undefined) ?? result.request.providerId
                    }
                  />
                ) : null}
                <div className="flex flex-wrap gap-2">
                  {result.response.approvalId && canReadApprovals ? (
                    <ButtonLink href="/approvals" variant="secondary">
                      Decide in Approvals
                    </ButtonLink>
                  ) : null}
                  <ButtonLink href="/transactions" variant="secondary">
                    See Payments
                  </ButtonLink>
                </div>
                <details className="group">
                  <summary className="cursor-pointer text-sm font-semibold text-brand-indigo">
                    Raw response
                  </summary>
                  <pre className="mt-2 overflow-x-auto rounded-xl border border-ink/10 bg-white p-3 text-xs">
                    <code className="font-mono">{JSON.stringify(result.response, null, 2)}</code>
                  </pre>
                </details>
              </>
            )}
          </div>
          <div className="glass-thin min-w-0 space-y-2 rounded-2xl p-4 sm:p-5">
            <h3 className="font-display text-base font-semibold tracking-tight">Request</h3>
            <pre className="overflow-x-auto rounded-xl border border-ink/10 bg-white p-3 text-xs leading-relaxed">
              <code className="font-mono">{JSON.stringify(result.request, null, 2)}</code>
            </pre>
          </div>
        </div>
      ) : null}
    </section>
  );
}
