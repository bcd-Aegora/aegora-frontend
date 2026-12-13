"use client";

import { useEffect, useState } from "react";
import { Button, Notice, StatusBadge } from "@/components/ui";
import { ApiClient, ApiClientError } from "@/lib/api/client";
import { formatUtc } from "@/lib/format";
import { describeDelivery, type Delivery } from "./deliveryStatus";

export function WebhookDeliveries({
  api,
  webhookId,
  canWrite,
}: {
  api: ApiClient;
  webhookId: string;
  canWrite: boolean;
}) {
  const [deliveries, setDeliveries] = useState<Delivery[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    api
      .listWebhookDeliveries(webhookId)
      .then((rows) => {
        if (cancelled) return;
        setDeliveries(rows);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiClientError ? err.message : "Could not load deliveries.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [api, webhookId, reload]);

  async function sendAgain(id: string) {
    setSending(id);
    setError(null);
    try {
      await api.retryWebhookDelivery(webhookId, id);
      setReload((n) => n + 1);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not send it again.");
    } finally {
      setSending(null);
    }
  }

  return (
    <div className="basis-full space-y-2 rounded-lg border border-ink/10 bg-surface p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-brand-indigo">Latest deliveries</p>
        <Button type="button" variant="secondary" onClick={() => setReload((n) => n + 1)}>
          Refresh
        </Button>
      </div>

      {error ? <Notice tone="danger">{error}</Notice> : null}

      {deliveries === null ? (
        error ? null : (
          <p className="text-xs text-brand-muted">Loading deliveries…</p>
        )
      ) : deliveries.length === 0 ? (
        <p className="text-xs text-brand-muted">Nothing sent yet. Test events are not listed here.</p>
      ) : (
        <ul className="divide-y divide-ink/10">
          {deliveries.map((delivery) => {
            const { tone, label, detail } = describeDelivery(delivery);
            return (
              <li key={delivery.id} className="flex flex-wrap items-center gap-2 py-2">
                <div className="min-w-0 basis-full">
                  <p className="break-words font-mono text-xs text-ink">{delivery.event}</p>
                  <p className="text-xs text-brand-muted">
                    {formatUtc(delivery.createdAt)} · {detail}
                  </p>
                </div>
                <StatusBadge tone={tone}>{label}</StatusBadge>
                {canWrite && delivery.status === "FAILED" ? (
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={sending !== null}
                    onClick={() => void sendAgain(delivery.id)}
                  >
                    {sending === delivery.id ? "Sending…" : "Send again"}
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
