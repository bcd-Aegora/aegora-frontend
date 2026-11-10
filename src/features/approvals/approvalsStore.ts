"use client";

import { useSyncExternalStore } from "react";
import { INITIAL_APPROVALS } from "./mockApprovals";
import type { ApprovalRequest } from "./types";

/**
 * Tiny client store so the nav badge, Overview, Approvals and Transactions agree
 * on the queue within one session. When the API is configured, ApprovalsPage
 * replaces this state with live rows after bootstrap.
 */
let state: readonly ApprovalRequest[] = INITIAL_APPROVALS;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function replaceApprovals(next: readonly ApprovalRequest[]) {
  state = next;
  emit();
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
  emit();
}

export function upsertApproval(row: ApprovalRequest) {
  const exists = state.some((item) => item.id === row.id);
  state = exists
    ? state.map((item) => (item.id === row.id ? row : item))
    : [row, ...state];
  emit();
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
