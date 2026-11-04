"use client";

import { useSyncExternalStore } from "react";
import { INITIAL_APPROVALS } from "./mockApprovals";
import type { ApprovalRequest } from "./types";

/**
 * Tiny client store so the nav badge, Overview, Approvals and Transactions agree
 * on the queue within one session. Demo only: replaced by server state once the API exists.
 */
let state: readonly ApprovalRequest[] = INITIAL_APPROVALS;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function decideApproval(
  id: string,
  status: "APPROVED" | "REJECTED",
  decidedBy: string,
  note: string,
) {
  state = state.map((item) =>
    item.id === id && item.status === "PENDING"
      ? {
          ...item,
          status,
          decidedBy,
          decidedAt: new Date().toISOString(),
          decisionNote: note.trim() || undefined,
        }
      : item,
  );
  listeners.forEach((listener) => listener());
}

export function useApprovals(): readonly ApprovalRequest[] {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => INITIAL_APPROVALS,
  );
}

export function usePendingApprovals(): readonly ApprovalRequest[] {
  const approvals = useApprovals();
  return approvals.filter((item) => item.status === "PENDING");
}
