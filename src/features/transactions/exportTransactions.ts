import type { Transaction } from "./types";

const CSV_COLUMNS = [
  "id",
  "requestedAt",
  "agentName",
  "providerName",
  "serviceName",
  "amount",
  "asset",
  "network",
  "decision",
  "outcome",
  "policyVersion",
  "reasonCodes",
  "approvedBy",
  "txHash",
  "receiptHash",
] as const;

/** Neutralize spreadsheet formula injection and apply RFC-4180 quoting. */
function escapeCsvCell(raw: string): string {
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function transactionsToCsv(transactions: readonly Transaction[]): string {
  const header = CSV_COLUMNS.join(",");
  const lines = transactions.map((tx) => {
    const values: Record<(typeof CSV_COLUMNS)[number], string> = {
      id: tx.id,
      requestedAt: tx.requestedAt,
      agentName: tx.agentName,
      providerName: tx.providerName,
      serviceName: tx.serviceName,
      amount: tx.amount,
      asset: tx.asset,
      network: tx.network,
      decision: tx.decision ?? "",
      outcome: tx.outcome,
      policyVersion: String(tx.policyVersion),
      reasonCodes: tx.reasonCodes.join(";"),
      approvedBy: tx.approvedBy ?? "",
      txHash: tx.txHash ?? "",
      receiptHash: tx.receiptHash ?? "",
    };
    return CSV_COLUMNS.map((col) => escapeCsvCell(values[col])).join(",");
  });
  return [header, ...lines].join("\r\n");
}

export function transactionsToJson(
  transactions: readonly Transaction[],
  exportedAt: string = new Date().toISOString(),
): string {
  return JSON.stringify(
    {
      exportedAt,
      count: transactions.length,
      transactions,
    },
    null,
    2,
  );
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
