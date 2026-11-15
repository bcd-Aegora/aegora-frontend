export type AllClearInput = {
  incidentsReady: boolean;
  approvalsReady: boolean;
  ledgerReady: boolean;
  policyFailures: number;
};

/**
 * Whether Home may say "Nothing needs you right now." Only when every input it depends on was
 * actually read: a failed or still-loading check is "unknown", never "all clear". The caller still
 * has to confirm the attention list is empty.
 */
export function canClaimAllClear(input: AllClearInput): boolean {
  return input.incidentsReady && input.approvalsReady && input.ledgerReady && input.policyFailures === 0;
}
