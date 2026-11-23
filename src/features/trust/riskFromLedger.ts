import type { Transaction } from "@/features/transactions/types";
import type { Incident } from "@/features/incidents/types";
import type { ReasonCode } from "@/lib/domain/decision";
import { REASON_COPY } from "@/lib/domain/decision";
import type { RiskEvent, RiskSeverity } from "./mockTrust";

const BLOCK_CODES = new Set<ReasonCode>([
  "PER_TX_LIMIT_EXCEEDED",
  "DAILY_BUDGET_EXCEEDED",
  "MONTHLY_BUDGET_EXCEEDED",
  "PROVIDER_NOT_VERIFIED",
  "PROVIDER_BLOCKED",
  "DUPLICATE_REQUEST",
  "VELOCITY_LIMIT_EXCEEDED",
  "REPEATED_FAILURES",
  "INCIDENT_ACTIVE",
  "AGENT_INACTIVE",
]);

function kindFor(code: ReasonCode | undefined): RiskEvent["kind"] {
  switch (code) {
    case "DUPLICATE_REQUEST":
      return "Duplicate / replay";
    case "VELOCITY_LIMIT_EXCEEDED":
      return "Velocity";
    case "REPEATED_FAILURES":
      return "Repeated failures";
    case "INCIDENT_ACTIVE":
    case "AGENT_INACTIVE":
      return "Incident";
    default:
      return "Amount or recipient change";
  }
}

function severityFor(decision: Transaction["decision"], code?: ReasonCode): RiskSeverity {
  if (decision === "BLOCK") {
    return code === "INCIDENT_ACTIVE" || code === "AGENT_INACTIVE" ? "critical" : "warning";
  }
  if (decision === "REVIEW" || decision === null) return "warning";
  return "info";
}

/**
 * Builds a risk feed from settlement ledger rows and active incidents.
 * Used when the dedicated risk-events API is not available yet.
 */
export function riskEventsFromLedger(input: {
  transactions: readonly Transaction[];
  incidents: readonly Incident[];
  agentNames?: ReadonlyMap<string, string>;
}): RiskEvent[] {
  const events: RiskEvent[] = [];

  for (const incident of input.incidents) {
    if (incident.status !== "ACTIVE") continue;
    const agentName =
      (incident.agentId && input.agentNames?.get(incident.agentId)) ||
      (incident.agentId ? incident.agentId : "Workspace");
    events.push({
      id: incident.id,
      occurredAt: incident.openedAt,
      kind: "Incident",
      severity: "critical",
      agentName,
      summary: incident.summary,
      reasonCode: "INCIDENT_ACTIVE",
    });
  }

  for (const tx of input.transactions) {
    if (tx.decision === "ALLOW") continue;
    const code = tx.reasonCodes.find((c) => BLOCK_CODES.has(c) || c === "APPROVAL_REQUIRED");
    const primary = code ?? tx.reasonCodes[0];
    events.push({
      id: `risk_${tx.id}`,
      occurredAt: tx.requestedAt,
      kind: kindFor(primary),
      severity: severityFor(tx.decision, primary),
      agentName: tx.agentName,
      summary:
        primary && REASON_COPY[primary]
          ? `${tx.amount} ${tx.asset} to ${tx.providerName}. ${REASON_COPY[primary]}`
          : `${tx.amount} ${tx.asset} to ${tx.providerName} · ${tx.decision ?? "decision not recorded"}.`,
      reasonCode: primary,
      transactionId: tx.id,
    });
  }

  return events.sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
}
