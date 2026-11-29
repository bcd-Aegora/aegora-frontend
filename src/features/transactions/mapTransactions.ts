import type {
  ApiAgent,
  ApiPaidService,
  ApiProvider,
  ApiReceipt,
  ApiTransaction,
} from "@/lib/api/types";
import type { Decision, ReasonCode } from "@/lib/domain/decision";
import { baseUnitsToDisplay } from "@/lib/money";
import type { Transaction, TxOutcome } from "./types";

const NETWORK_LABELS: Record<string, string> = {
  "eip155:84532": "Base Sepolia",
  "eip155:8453": "Base",
};

function outcomeFromStatus(status: ApiTransaction["status"]): TxOutcome {
  switch (status) {
    case "SETTLED":
      return "SETTLED";
    case "FAILED":
      return "REFUSED";
    case "UNCERTAIN":
      return "UNKNOWN_SETTLEMENT";
    case "CREATED":
    case "SUBMITTED":
      return "APPROVED_SETTLING";
    default:
      return "APPROVED_SETTLING";
  }
}

/** Map settlement ledger rows into the console Transaction view model. */
export function mapApiTransactions(input: {
  rows: readonly ApiTransaction[];
  agents: readonly ApiAgent[];
  services: readonly ApiPaidService[];
  receipts?: readonly ApiReceipt[];
  providers?: readonly ApiProvider[];
}): Transaction[] {
  const agentsById = new Map(input.agents.map((a) => [a.id, a]));
  const servicesByKey = new Map(input.services.map((s) => [s.externalKey, s]));
  const servicesById = new Map(input.services.map((s) => [s.id, s]));
  const providersById = new Map((input.providers ?? []).map((p) => [p.id, p]));
  const receiptsByPaymentRequest = new Map(
    (input.receipts ?? []).map((r) => [r.paymentRequestId, r]),
  );

  return input.rows.map((row) => {
    const agent = agentsById.get(row.agentId);
    const service =
      servicesByKey.get(row.providerId) ?? servicesById.get(row.providerId) ?? null;
    const provider = service
      ? providersById.get(service.providerId)
      : providersById.get(row.providerId);
    const receipt = receiptsByPaymentRequest.get(row.paymentRequestId);
    const outcome = outcomeFromStatus(row.status);
    const decision: Decision | null = row.decision ?? null;
    const reasonCodes = (row.reasonCodes ?? []) as ReasonCode[];
    return {
      id: row.id,
      correlationId: row.correlationId ?? row.id,
      requestedAt: row.createdAt,
      agentId: row.agentId,
      agentName: agent?.name ?? row.agentId,
      paymentRequestId: row.paymentRequestId,
      providerId: row.providerId,
      providerName: provider?.name ?? service?.name ?? row.providerId,
      providerVerified: provider?.verified ?? false,
      serviceName: service?.name ?? row.providerId,
      amount: baseUnitsToDisplay(row.amountBaseUnits),
      asset: row.asset,
      network: NETWORK_LABELS[row.network] ?? row.network,
      decision,
      reasonCodes,
      policyVersion: row.policyVersion ?? 0,
      approvalId: row.approvalId ?? undefined,
      outcome,
      riskNote:
        row.failureDetail ??
        (row.settlementReference
          ? `Settlement reference ${row.settlementReference}.`
          : "Settlement ledger entry."),
      txHash: row.settlementReference ?? undefined,
      requestHash: row.paymentRequestId,
      responseHash: row.policyHash ?? row.id,
      receiptHash: receipt?.receiptHash,
      anchorTx:
        receipt?.anchorStatus === "ANCHORED"
          ? (receipt.anchorReference ?? undefined)
          : undefined,
    };
  });
}
