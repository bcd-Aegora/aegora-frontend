"use client";

import { useSyncExternalStore } from "react";
import { ApiClient } from "@/lib/api/client";
import { INITIAL_APPROVALS } from "./mockApprovals";
import type { ApprovalRequest } from "./types";

/**
 * Tiny client store so the nav badge, Overview, Approvals and Transactions agree
 * on the queue within one session. When the API is configured, ApprovalsPage
 * replaces this state with live rows after bootstrap.
 */
let state: readonly ApprovalRequest[] = INITIAL_APPROVALS;

export type ApprovalsLoad = "idle" | "ready" | "failed";

/**
 * Whether `state` is real. Demo mode has nothing to fetch, so the mock rows are the data. In live
 * mode the rows stay as they were for existing consumers, but nothing is known until a load lands.
 * isConfigured() reads a build-time env var, so server and client agree.
 */
let load: ApprovalsLoad = new ApiClient({ workspaceId: "ws_demo" }).isConfigured() ? "idle" : "ready";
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
  load = "ready";
  emit();
}

/** A failed load leaves the rows untouched but records that the queue is unknown. */
export function setApprovalsFailed() {
  load = "failed";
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

const SERVER_LOAD: ApprovalsLoad = "idle";

export type PendingApprovalsState = { pending: readonly ApprovalRequest[]; ready: boolean; failed: boolean };

/** Stable pending list while nothing changes, so useMemo/useSyncExternalStore consumers do not churn. */
export function pendingFrom(rows: readonly ApprovalRequest[], status: ApprovalsLoad): PendingApprovalsState {
  return {
    pending: status === "ready" ? rows.filter((item) => item.status === "PENDING") : [],
    ready: status === "ready",
    failed: status === "failed",
  };
}

/** Pending approvals plus whether they are known. Not ready means "unknown", never "none". */
export function usePendingApprovalsState(): PendingApprovalsState {
  const rows = useApprovals();
  const status = useSyncExternalStore(subscribe, () => load, () => SERVER_LOAD);
  return pendingFrom(rows, status);
}
