"use client";

import { useEffect } from "react";
import { ApiClient } from "@/lib/api/client";
import { mapApiApproval } from "./mapApiApproval";
import { replaceApprovals, resetApprovals, setApprovalsFailed } from "./approvalsStore";

/**
 * Loads the workspace approval queue once per console session so Overview,
 * the nav badge, and Approvals agree without visiting the Approvals page first.
 */
export function ApprovalsSync({ workspaceId }: { workspaceId: string }) {
  useEffect(() => {
    const api = new ApiClient({ workspaceId });
    if (!api.isConfigured()) return;
    let cancelled = false;
    resetApprovals();
    (async () => {
      try {
        await api.bootstrapDemo();
        const rows = await api.listApprovals();
        if (!cancelled) replaceApprovals(rows.map(mapApiApproval));
      } catch {
        // Overview / Approvals pages still surface their own load errors.
        if (!cancelled) setApprovalsFailed();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [workspaceId]);

  return null;
}
