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
} from "@/components/ui";
import { describePreflightError } from "@/features/preflight/describePreflightError";
import { ApiClientError, type ApiClient } from "@/lib/api/client";
import type {
  ApiAgent,
  ApiPaidService,
  ApiPreflightResult,
  ApiProvider,
  ApiReceipt,
  ApiTransaction,
} from "@/lib/api/types";
import { DECISION_META, REASON_COPY } from "@/lib/domain/decision";
import {
  buildPreflightRequest,
  type PreflightBody,
  type PreflightFieldErrors,
  type PreflightForm,
} from "./buildPreflightRequest";
import type { Loaded } from "./loaded";
import { effectiveId, isSelectable } from "./selectable";
import { getAllowSettlementExpiry, isAllowSettlementExpired } from "./settlementWindow";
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

type Settlement =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "rejected"; message: string; expired: boolean; retryable: boolean }
  | { status: "unknown"; message: string }
  | {
      status: "result";
      transaction: ApiTransaction;
      receiptStatus: "not-applicable" | "loading" | "loaded" | "unavailable";
      receipt?: ApiReceipt;
      receiptError?: string;
    };

type FormState = Omit<PreflightForm, "agentId" | "providerId">;

const REASON_LOOKUP: Record<string, string | undefined> = REASON_COPY;

function newKey(): string {
  return `pf_${crypto.randomUUID()}`;
}

function statusSuffix(status: string): string {
  if (status === "PAUSED") return " (paused)";
  if (status === "REVOKED") return " (revoked)";
  return "";
}

function settlementFailure(error: unknown): Exclude<Settlement, { status: "idle" | "submitting" | "result" }> {
  if (error instanceof ApiClientError) {
    const detail = `${error.message} (${error.code})${error.correlationId ? ` Reference ${error.correlationId}.` : ""}`;
    const expired =
      /expired|too old to pay|run preflight again/i.test(error.message) ||
      /EXPIRED/i.test(error.code);
    if (expired) {
      return {
        status: "rejected",
        message: `This Preflight is no longer valid. Send a fresh Preflight. Backend response: ${detail}`,
        expired: true,
        retryable: false,
      };
    }

    const approvalRequired = /human approval|approval threshold|approval required/i.test(error.message);
    if (approvalRequired) {
      return {
        status: "rejected",
        message: `The Backend requires approval before settlement. Use the existing Approvals workflow. Backend response: ${detail}`,
        expired: false,
        retryable: false,
      };
    }

    if (error.status >= 400 && error.status < 500) {
      return {
        status: "rejected",
        message: `Settlement was rejected: ${detail}`,
        expired: false,
        retryable: true,
      };
    }

    return {
      status: "unknown",
      message: `The Backend did not confirm the settlement result: ${detail} Check Payments before retrying; do not retry an uncertain transaction blindly.`,
    };
  }

  const reason = error instanceof Error ? error.message : "No response was received.";
  return {
    status: "unknown",
    message: `The settlement result could not be confirmed: ${reason} Check Payments before retrying; do not retry an uncertain transaction blindly.`,
  };
}

export function PreflightConsole({
  api,
  live,
  canReadApprovals,
  canExecutePayments,
  agents,
  providers,
  services,
  agentId,
  onAgentChange,
}: {
  api: ApiClient;
  live: boolean;
  canReadApprovals: boolean;
  canExecutePayments: boolean;
  agents: Loaded<ApiAgent>;
  providers: Loaded<ApiProvider>;
  services: Loaded<ApiPaidService>;
  agentId: string;
  onAgentChange: (id: string) => void;
}) {
  const [fields, setFields] = useState<FormState>({
    amountBaseUnits: "50000",
    asset: "USDC",
    network: "eip155:84532",
    category: "data",
    orderId: "",
  });
  const [providerSelection, setProviderSelection] = useState("");
  const [serviceExternalKey, setServiceExternalKey] = useState("");
  const [errors, setErrors] = useState<PreflightFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [key, setKey] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<Result>({ status: "idle" });
  const [settlement, setSettlement] = useState<Settlement>({ status: "idle" });
  const [currentTime, setCurrentTime] = useState(0);
  const inFlight = useRef(false);
  const settlementInFlight = useRef(false);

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

  useEffect(() => {
    if (result.status !== "done" || result.response.decision !== "ALLOW") return;
    const refreshTime = () => setCurrentTime(Date.now());
    const initialRefresh = window.setTimeout(refreshTime, 0);
    const timer = window.setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => {
      window.clearTimeout(initialRefresh);
      window.clearInterval(timer);
    };
  }, [result]);

  function setField<K extends keyof FormState>(name: K, value: FormState[K]) {
    setFields((f) => ({ ...f, [name]: value }));
  }

  const noProviders = providers.status === "ready" && providers.items.length === 0;
  const noServices = services.status === "ready" && services.items.length === 0;
  const listFailed =
    agents.status === "failed" || providers.status === "failed" || services.status === "failed";
  const noAgents = agents.status === "ready" && agents.items.length === 0;
  const selectedProviderId =
    providers.status === "ready" ? effectiveId(providers.items, providerSelection) : "";
  const activeServices =
    services.status === "ready"
      ? services.items.filter(
          (service) => service.providerId === selectedProviderId && service.status === "ACTIVE",
        )
      : [];
  const selectedService = activeServices.find((service) => service.externalKey === serviceExternalKey);
  const noActiveServices =
    services.status === "ready" && selectedProviderId !== "" && activeServices.length === 0;
  const resultService =
    result.status === "done" && services.status === "ready"
      ? services.items.find((service) => service.externalKey === result.request.providerId)
      : undefined;
  const resultProvider =
    resultService && providers.status === "ready"
      ? providers.items.find((provider) => provider.id === resultService.providerId)
      : undefined;

  async function send() {
    if (inFlight.current) return;
    if (key === "") {
      setFormError("The request key is not ready yet. Try again in a moment.");
      return;
    }
    const built = buildPreflightRequest(
      { ...fields, providerId: selectedService?.externalKey ?? "", agentId },
      key,
    );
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
    setSettlement({ status: "idle" });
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

  async function settle() {
    if (
      settlementInFlight.current ||
      result.status !== "done" ||
      result.response.decision !== "ALLOW" ||
      !canExecutePayments
    ) {
      return;
    }

    const expiry = getAllowSettlementExpiry(result.response.evaluatedAt);
    if (!expiry || isAllowSettlementExpired(result.response.evaluatedAt, Date.now())) {
      setSettlement({
        status: "rejected",
        message: "This Preflight has expired or its validity could not be verified. Send a fresh Preflight before settling.",
        expired: true,
        retryable: false,
      });
      return;
    }

    settlementInFlight.current = true;
    setSettlement({ status: "submitting" });
    try {
      const transaction = await api.settlePayment(result.response.requestId);
      setSettlement({
        status: "result",
        transaction,
        receiptStatus: transaction.status === "SETTLED" ? "loading" : "not-applicable",
      });

      if (transaction.status === "SETTLED") {
        try {
          const receipt = await api.getReceiptByPaymentRequest(result.response.requestId);
          setSettlement({
            status: "result",
            transaction,
            receiptStatus: "loaded",
            receipt,
          });
        } catch (error) {
          const detail = error instanceof ApiClientError
            ? `${error.message} (${error.code})`
            : error instanceof Error
              ? error.message
              : "No response was received.";
          setSettlement({
            status: "result",
            transaction,
            receiptStatus: "unavailable",
            receiptError: detail,
          });
        }
      }
    } catch (error) {
      setSettlement(settlementFailure(error));
    } finally {
      settlementInFlight.current = false;
    }
  }

  const unresolvedSettlement =
    settlement.status === "unknown" ||
    (settlement.status === "result" &&
      ["CREATED", "SUBMITTED", "UNCERTAIN"].includes(settlement.transaction.status));
  const canSend =
    agents.status === "ready" &&
    providers.status === "ready" &&
    services.status === "ready" &&
    isSelectable(agents.items, agentId) &&
    isSelectable(providers.items, selectedProviderId) &&
    selectedService !== undefined &&
    key !== "" &&
    !sending &&
    settlement.status !== "submitting" &&
    !unresolvedSettlement;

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
              label="Provider"
              value={selectedProviderId}
              onChange={(e) => {
                setProviderSelection(e.target.value);
                setServiceExternalKey("");
              }}
              disabled={providers.status !== "ready"}
            >
              <option value="">Choose a provider</option>
              {providers.status === "ready"
                ? providers.items.map((provider) => (
                    <option key={provider.id} value={provider.id} disabled={provider.status !== "ACTIVE"}>
                      {provider.name}
                      {statusSuffix(provider.status)}
                    </option>
                  ))
                : null}
            </SelectField>
            <SelectField
              label="Service"
              value={serviceExternalKey}
              onChange={(e) => setServiceExternalKey(e.target.value)}
              error={errors.providerId}
              disabled={services.status !== "ready" || selectedProviderId === "" || activeServices.length === 0}
            >
              <option value="">
                {services.status === "loading"
                  ? "Loading services…"
                  : selectedProviderId
                    ? "Choose an active service"
                    : "Choose a provider first"}
              </option>
              {services.status === "ready"
                ? activeServices.map((service) => (
                    <option key={service.id} value={service.externalKey}>
                      {service.name} ({service.externalKey})
                    </option>
                  ))
                : null}
            </SelectField>
            {services.status === "loading" ? (
              <p role="status" className="text-sm text-brand-muted sm:col-span-2">
                Loading available services…
              </p>
            ) : null}
            {services.status === "failed" ? (
              <p role="alert" className="text-sm text-bad-ink sm:col-span-2">
                Services could not be loaded. Retry after the service list error above is resolved.
              </p>
            ) : null}
            {noServices ? (
              <p className="text-sm text-brand-muted sm:col-span-2">
                No services are registered in this workspace yet.
              </p>
            ) : null}
            {noActiveServices ? (
              <p className="text-sm text-brand-muted sm:col-span-2">
                This Provider has no active services available for Preflight.
              </p>
            ) : null}
            <Field
              label="Amount (base units)"
              hint="Base units: 50000 = 0.05 USDC at 6 decimals"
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
            <div className="grid gap-1.5 sm:col-span-2">
              <Field
                label="Idempotency key"
                hint="Generated for you. A new key is made after every send, so each send is a new payment request."
                value={key}
                readOnly
                placeholder="Generating…"
              />
              <div>
                <Button variant="secondary" onClick={() => setKey(newKey())} disabled={sending}>
                  New key
                </Button>
              </div>
            </div>
            {noAgents ? (
              <div className="glass-thin flex flex-wrap items-center justify-between gap-3 rounded-xl p-3 text-sm sm:col-span-2">
                <p>No agents yet.</p>
                <ButtonLink href="/agents" variant="secondary">
                  Create an agent
                </ButtonLink>
              </div>
            ) : null}
            {noProviders ? (
              <p className="text-sm text-brand-muted sm:col-span-2">
                No providers yet.{" "}
                <ButtonLink href="/services" variant="link">
                  Open the service catalog
                </ButtonLink>
              </p>
            ) : null}
            {listFailed ? (
              <p className="text-sm text-brand-muted sm:col-span-2">
                Send is off until the agent, provider, and service lists load. See the message above.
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
                  <div className="space-y-3 rounded-xl border border-ink/10 bg-white/70 p-3">
                    <h4 className="text-sm font-semibold">Payment request</h4>
                    <dl className="grid gap-2 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-brand-muted">PaymentRequest ID</dt>
                        <dd className="break-all font-mono text-xs">{result.response.requestId}</dd>
                      </div>
                      <div>
                        <dt className="text-brand-muted">Amount and asset</dt>
                        <dd>{result.request.amountBaseUnits} base units {result.request.asset}</dd>
                      </div>
                      <div>
                        <dt className="text-brand-muted">Agent</dt>
                        <dd>{agents.status === "ready" ? agents.items.find((item) => item.id === result.request.agentId)?.name ?? result.request.agentId : result.request.agentId}</dd>
                      </div>
                      <div>
                        <dt className="text-brand-muted">Provider</dt>
                        <dd>
                          {resultService
                            ? `${resultProvider?.name ?? resultService.providerId} / ${resultService.name}`
                            : result.request.providerId}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-brand-muted">Policy version</dt>
                        <dd>{result.response.policyVersion}</dd>
                      </div>
                      <div>
                        <dt className="text-brand-muted">Manual approval</dt>
                        <dd>Not required by this Preflight decision. Backend and on-chain checks still apply.</dd>
                      </div>
                    </dl>
                    {(() => {
                      const expiry = getAllowSettlementExpiry(result.response.evaluatedAt);
                      if (expiry === null) {
                        return (
                          <p role="alert" className="text-sm text-bad-ink">
                            Preflight validity could not be verified. Send a fresh Preflight before settling.
                          </p>
                        );
                      }
                      if (currentTime >= expiry) {
                        return (
                          <p role="alert" className="text-sm text-bad-ink">
                            This Preflight expired at {new Date(expiry).toLocaleString()}. Send a fresh Preflight before settling.
                          </p>
                        );
                      }
                      return (
                        <p className="text-sm text-brand-muted">
                          Valid until <time dateTime={new Date(expiry).toISOString()}>{new Date(expiry).toLocaleString()}</time>. The Backend enforces this expiry.
                        </p>
                      );
                    })()}
                    {!canExecutePayments ? (
                      <p role="status" className="text-sm text-brand-muted">
                        Your workspace role can run Preflight but cannot execute payments.
                      </p>
                    ) : null}
                  </div>
                ) : result.response.decision === "REVIEW" ? (
                  <p className="text-sm text-brand-muted">
                    Manual approval is required. Complete the existing Approvals and wallet-signature workflow before settlement.
                  </p>
                ) : null}
                {settlement.status === "submitting" ? (
                  <Notice tone="info">
                    <p role="status">Requesting settlement for this PaymentRequest…</p>
                  </Notice>
                ) : null}
                {settlement.status === "rejected" ? (
                  <Notice tone={settlement.expired ? "warning" : "danger"}>
                    <p role="alert">{settlement.message}</p>
                  </Notice>
                ) : null}
                {settlement.status === "unknown" ? (
                  <Notice tone="warning">
                    <p role="alert">{settlement.message}</p>
                    <ButtonLink href="/transactions" variant="secondary">
                      Check Payments
                    </ButtonLink>
                  </Notice>
                ) : null}
                {settlement.status === "result" ? (
                  <div className="space-y-3 rounded-xl border border-ink/10 bg-white/70 p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold">Settlement status</span>
                      <span className="rounded-full border border-ink/15 px-2 py-0.5 font-mono text-xs">
                        {settlement.transaction.status}
                      </span>
                    </div>
                    {settlement.transaction.settlementReference ? (
                      <p className="break-all text-sm">
                        Transaction hash / settlement reference:{" "}
                        <code className="font-mono text-xs">{settlement.transaction.settlementReference}</code>
                      </p>
                    ) : null}
                    {settlement.transaction.failureDetail ? (
                      <p role="alert" className="text-sm text-bad-ink">
                        {settlement.transaction.failureDetail}
                      </p>
                    ) : null}
                    {settlement.transaction.status === "UNCERTAIN" ? (
                      <p className="text-sm text-brand-muted">
                        The chain outcome is uncertain. Do not retry blindly; inspect or reconcile this transaction in Payments.
                      </p>
                    ) : settlement.transaction.status === "CREATED" || settlement.transaction.status === "SUBMITTED" ? (
                      <p role="status" className="text-sm text-brand-muted">
                        Settlement is still pending. This is not confirmed as SETTLED.
                      </p>
                    ) : null}
                    {settlement.transaction.status === "SETTLED" ? (
                      <div className="text-sm">
                        <p className="font-semibold text-good-ink">Payment confirmed as SETTLED.</p>
                        {settlement.receiptStatus === "loading" ? (
                          <p role="status" className="text-brand-muted">Checking evidence anchor status…</p>
                        ) : settlement.receiptStatus === "loaded" && settlement.receipt ? (
                          <p>
                            Evidence anchor: <strong>{settlement.receipt.anchorStatus}</strong>
                            {settlement.receipt.anchorDetail ? ` — ${settlement.receipt.anchorDetail}` : ""}
                          </p>
                        ) : settlement.receiptStatus === "unavailable" ? (
                          <p className="text-brand-muted">
                            Evidence anchor status is unavailable: {settlement.receiptError}
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                    <ButtonLink
                      href={`/transactions?tx=${encodeURIComponent(settlement.transaction.id)}`}
                      variant="secondary"
                    >
                      View transaction in Payments
                    </ButtonLink>
                  </div>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  {result.response.decision === "ALLOW" &&
                  canExecutePayments &&
                  settlement.status !== "submitting" &&
                  settlement.status !== "unknown" &&
                  settlement.status !== "result" &&
                  (() => {
                    const expiry = getAllowSettlementExpiry(result.response.evaluatedAt);
                    return expiry !== null && currentTime > 0 && currentTime < expiry &&
                      (settlement.status === "idle" || settlement.retryable);
                  })() ? (
                    <Button onClick={() => void settle()}>
                      {settlement.status === "rejected" ? "Try Settlement Again" : "Settle Payment"}
                    </Button>
                  ) : null}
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
