"use client";

import { useRef, useState } from "react";
import { Button, ButtonLink, Notice } from "@/components/ui";
import { ApiClientError, type ApiClient } from "@/lib/api/client";
import type { ApiTransaction } from "@/lib/api/types";
import { baseUnitsToDisplay } from "@/lib/money";
import { describeSettleError, describeSettlement, explorerTxUrl } from "./describeSettlement";

type State =
  | { status: "idle" }
  | { status: "confirming" }
  | { status: "settling" }
  | { status: "done"; tx: ApiTransaction }
  /** `uncertain`: no answer (timeout, network, 5xx). The payment may exist: never offer Settle again. */
  | { status: "failed"; message: string; uncertain: boolean };

/**
 * Pays an ALLOW decision or an approved REVIEW from the console, the same call an agent makes
 * (`POST /v1/payments/settle`). UX only: the backend checks permission, policy,
 * on-chain readiness and idempotency.
 */
export function SettleNow({
  api,
  paymentRequestId,
  amountBaseUnits,
  asset,
  network,
  providerName,
  onSettled,
  oneStep = false,
}: {
  api: ApiClient;
  paymentRequestId: string;
  amountBaseUnits: string;
  asset: string;
  network: string;
  providerName: string;
  /** Called only once the funds have moved. */
  onSettled?: () => void;
  /** Pay on the first click: the button itself names the amount and payee, so there is no second prompt. */
  oneStep?: boolean;
}) {
  const [state, setState] = useState<State>({ status: "idle" });
  const inFlight = useRef(false);
  const amount = `${baseUnitsToDisplay(amountBaseUnits)} ${asset}`;

  async function settle() {
    if (inFlight.current) return;
    inFlight.current = true;
    setState({ status: "settling" });
    try {
      const tx = await api.settlePayment(paymentRequestId);
      setState({ status: "done", tx });
      if (tx.status === "SETTLED") onSettled?.();
    } catch (error) {
      const answered = error instanceof ApiClientError && error.status < 500;
      setState({
        status: "failed",
        uncertain: !answered,
        message: answered
          ? describeSettleError(error)
          : "No answer from the Aegora API, so the payment may or may not have gone through. Do not pay again: check Payments.",
      });
    } finally {
      inFlight.current = false;
    }
  }

  if (state.status === "done") {
    const view = describeSettlement(state.tx);
    const link = explorerTxUrl(state.tx.network, state.tx.settlementReference);
    return (
      <div className="space-y-2">
        <Notice tone={view.tone}>
          <p className="font-semibold">
            {view.title}: {amount} to {providerName}
          </p>
          <p>{view.detail}</p>
          {state.tx.settlementReference && !link ? (
            <p className="font-mono text-xs">Reference {state.tx.settlementReference}</p>
          ) : null}
        </Notice>
        <div className="flex flex-wrap gap-2">
          {link ? (
            <a
              href={link}
              target="_blank"
              rel="noreferrer"
              className="self-center text-sm font-semibold text-brand-indigo underline underline-offset-2"
            >
              View on BaseScan
            </a>
          ) : null}
          <ButtonLink href="/transactions" variant="secondary">
            Open in Payments
          </ButtonLink>
        </div>
      </div>
    );
  }

  if (state.status === "failed") {
    return (
      <div className="space-y-2">
        <Notice tone={state.uncertain ? "warning" : "danger"}>{state.message}</Notice>
        {state.uncertain ? (
          <ButtonLink href="/transactions" variant="secondary">
            Check Payments
          </ButtonLink>
        ) : (
          <Button variant="secondary" onClick={() => setState({ status: "idle" })}>
            Back
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="glass-thin space-y-2 rounded-xl p-3">
      <p className="text-sm font-semibold text-ink">Next step: settle the payment</p>
      <p className="text-sm">
        Pay <strong>{amount}</strong> on <code className="font-mono text-xs">{network}</code> to{" "}
        <strong>{providerName}</strong>. {oneStep ? "One click pays" : "Nothing is sent until you confirm, and confirming moves"}{" "}
        real funds from the agent&apos;s vault.
      </p>
      {oneStep ? (
        <Button variant="approve" onClick={() => void settle()} disabled={state.status === "settling"}>
          {state.status === "settling" ? "Settling…" : `Pay ${amount} to ${providerName}`}
        </Button>
      ) : state.status === "idle" ? (
        <Button onClick={() => setState({ status: "confirming" })}>Settle now</Button>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button variant="approve" onClick={() => void settle()} disabled={state.status === "settling"}>
            {state.status === "settling" ? "Settling…" : `Confirm: pay ${amount}`}
          </Button>
          <Button
            variant="ghost"
            onClick={() => setState({ status: "idle" })}
            disabled={state.status === "settling"}
          >
            Cancel
          </Button>
        </div>
      )}
    </div>
  );
}
