"use client";

import { useSyncExternalStore } from "react";
import { ApiClient } from "@/lib/api/client";
import { noteDataChanged } from "@/lib/state/dataRevision";
import { INITIAL_APPROVALS } from "./mockApprovals";
import type { ApprovalRequest } from "./types";

/**
 * Tiny client store so the nav badge, Overview, Approvals and Transactions agree
 * on the queue within one session. When the API is configured, ApprovalsPage
 * replaces this state with live rows after bootstrap.
 */
export type ApprovalsLoad = "idle" | "ready" | "failed";

const LIVE = new ApiClient({ workspaceId: "ws_demo" }).isConfigured();

/** Live mode starts empty: the sample rows are demo data and must never stand in for the real queue. */
let state: readonly ApprovalRequest[] = LIVE ? [] : INITIAL_APPROVALS;

/**
 * Whether `state` is real. Demo mode has nothing to fetch, so the mock rows are the data. In live
 * mode the rows stay as they were for existing consumers, but nothing is known until a load lands.
 * isConfigured() reads a build-time env var, so server and client agree.
 */
let load: ApprovalsLoad = LIVE ? "idle" : "ready";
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

/** Forget what was loaded (workspace change or a fresh sync). Live only: demo rows are always valid. */
export function resetApprovals() {
  if (!LIVE) return;
  state = [];
  load = "idle";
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
  noteDataChanged();
}

const NONE: readonly ApprovalRequest[] = [];

/** Rows people may see: nothing until the queue is known, so unknown never shows stale or sample rows. */
export function visibleRows(rows: readonly ApprovalRequest[], status: ApprovalsLoad): readonly ApprovalRequest[] {
  return status === "ready" ? rows : NONE;
}

function useLoadStatus(): ApprovalsLoad {
  return useSyncExternalStore(subscribe, () => load, () => SERVER_LOAD);
}

export function useApprovals(): readonly ApprovalRequest[] {
  const rows = useSyncExternalStore(
    subscribe,
    () => state,
    () => NONE,
  );
  return visibleRows(rows, useLoadStatus());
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
  return pendingFrom(rows, useLoadStatus());
}
