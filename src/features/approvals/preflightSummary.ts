const TRUST_MARKER = ". Trust: ";

/**
 * Swaps the backend's reason codes for readable sentences in the preflight step,
 * keeping the provider trust evidence that follows them.
 */
export function preflightSummary(backendSummary: string, reasons: string[]): string {
  if (reasons.length === 0) return backendSummary;
  const readable = reasons.join(" ");
  const at = backendSummary.indexOf(TRUST_MARKER);
  if (at === -1) return readable;
  return `${readable.replace(/\.$/, "")}${backendSummary.slice(at)}`;
}
