"use client";

import { useEffect } from "react";
import { useDataRevision } from "@/lib/state/dataRevision";
import { ApiClient } from "@/lib/api/client";
import { loadApprovals } from "./loadApprovals";
import { replaceApprovals, resetApprovals, setApprovalsFailed } from "./approvalsStore";

/**
 * Loads the workspace approval queue once per console session so Overview,
 * the nav badge, and Approvals agree without visiting the Approvals page first.
 * A change made on any page re-reads it, so one decision updates every count at once.
 */
export function ApprovalsSync({ workspaceId }: { workspaceId: string }) {
  const dataRevision = useDataRevision();

  useEffect(() => {
    resetApprovals();
  }, [workspaceId]);

  useEffect(() => {
    const api = new ApiClient({ workspaceId });
    if (!api.isConfigured()) return;
    let cancelled = false;
    (async () => {
      try {
        await api.bootstrapDemo();
        const rows = await loadApprovals(api);
        if (!cancelled) replaceApprovals(rows);
      } catch {
        // Overview / Approvals pages still surface their own load errors.
        if (!cancelled) setApprovalsFailed();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [workspaceId, dataRevision]);

  return null;
}
