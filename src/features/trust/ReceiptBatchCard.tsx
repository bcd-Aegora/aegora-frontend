"use client";

import { useState } from "react";
import { Button, Card, Notice } from "@/components/ui";
import { ApiClient } from "@/lib/api/client";
import { describeBatchError, describeBatchResult, type BatchMessage } from "./receiptBatch";

/** Waiting for a transaction to be mined takes longer than an ordinary API call. */
const BATCH_TIMEOUT_MS = 90_000;

export function ReceiptBatchCard({
  workspaceId,
  unanchored,
  onAnchored,
}: {
  workspaceId: string;
  unanchored: number;
  onAnchored: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<BatchMessage | null>(null);

  if (unanchored === 0 && !message) return null;

  async function anchor() {
    setBusy(true);
    setMessage(null);
    try {
      const api = new ApiClient({ workspaceId, timeoutMs: BATCH_TIMEOUT_MS });
      setMessage(describeBatchResult(await api.anchorReceiptBatch()));
      onAnchored();
    } catch (error) {
      setMessage(describeBatchError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      {unanchored > 0 ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 !rounded-[1.4rem] !p-5">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">
              {unanchored} receipt{unanchored === 1 ? "" : "s"} not anchored yet
            </p>
            <p className="mt-1 text-xs text-brand-muted">
              Anchoring sends one transaction for up to 200 receipts, oldest first. The server pays the
              gas. No money moves.
            </p>
          </div>
          <Button onClick={anchor} disabled={busy} aria-busy={busy}>
            {busy ? "Anchoring…" : "Anchor batch"}
          </Button>
        </Card>
      ) : null}
      {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}
    </div>
  );
}
