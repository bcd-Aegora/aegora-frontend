"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Button, Field, Notice, StatusBadge } from "@/components/ui";
import { ApiClient, ApiClientError } from "@/lib/api/client";
import { WebhookDeliveries } from "./WebhookDeliveries";

const ALL_EVENTS = [
  "approval.requested",
  "approval.approved",
  "approval.rejected",
  "payment.settled",
] as const;

type WebhookItem = {
  id: string;
  url: string;
  events: string[];
  secretPrefix: string;
  active: boolean;
  createdAt: string;
};

export function WebhooksSection({
  workspaceId,
  live,
  canWrite,
}: {
  workspaceId: string;
  live: boolean;
  canWrite: boolean;
}) {
  const api = useMemo(() => new ApiClient({ workspaceId }), [workspaceId]);
  const [hooks, setHooks] = useState<WebhookItem[]>([]);
  const [loading, setLoading] = useState(live);
  const [url, setUrl] = useState("");
  const [selectedEvents, setSelectedEvents] = useState<string[]>([...ALL_EVENTS]);
  const [busy, setBusy] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [testNotice, setTestNotice] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const [revealed, setRevealed] = useState<{ id: string; secret: string } | null>(null);

  useEffect(() => {
    if (!live) return;
    let cancelled = false;
    api
      .listWebhooks()
      .then((rows) => {
        if (!cancelled) setHooks(rows);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load webhooks.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [api, live]);

  function toggleEvent(evt: string) {
    setSelectedEvents((prev) =>
      prev.includes(evt) ? prev.filter((e) => e !== evt) : [...prev, evt],
    );
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !live) return;
    const trimmed = url.trim();
    if (!trimmed) {
      setError("Enter a webhook endpoint URL.");
      return;
    }
    if (selectedEvents.length === 0) {
      setError("Select at least one event.");
      return;
    }
    setBusy(true);
    setError(null);
    setRevealed(null);
    try {
      const created = await api.createWebhook({ url: trimmed, events: selectedEvents });
      setHooks((prev) => [created, ...prev]);
      setRevealed({ id: created.id, secret: created.signingSecret });
      setUrl("");
    } catch (err) {
      setError(err instanceof ApiClientError || err instanceof Error ? err.message : "Could not add webhook.");
    } finally {
      setBusy(false);
    }
  }

  async function handleTest(id: string) {
    if (busy) return;
    setBusy(true);
    setError(null);
    setTestNotice(null);
    try {
      const res = await api.testWebhook(id);
      setTestNotice(
        res.ok
          ? { tone: "success", text: `Test event delivered (HTTP ${res.statusCode}).` }
          : {
              tone: "danger",
              text: res.statusCode
                ? `Endpoint returned HTTP ${res.statusCode}.`
                : "Could not reach endpoint (timeout or network error).",
            },
      );
    } catch (err) {
      setError(err instanceof ApiClientError || err instanceof Error ? err.message : "Test delivery failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    if (busy) return;
    setBusy(true);
    setError(null);
    setTestNotice(null);
    try {
      await api.deleteWebhook(id);
      // A removed endpoint's signing secret is useless, so stop showing it.
      setRevealed((prev) => (prev?.id === id ? null : prev));
      setHooks((prev) => prev.filter((h) => h.id !== id));
    } catch (err) {
      setError(err instanceof ApiClientError || err instanceof Error ? err.message : "Could not delete webhook.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="glass-thin space-y-4 rounded-2xl p-5">
      <div>
        <h3 className="font-display text-base font-semibold tracking-tight text-brand-indigo">Webhooks</h3>
        <p className="mt-1 text-sm text-brand-muted">
          Receive signed HMAC-SHA256 notifications when a payment needs approval, is decided, or settles.
        </p>
      </div>

      {!live ? (
        <p className="text-sm text-brand-muted">Connect a live backend to register webhook endpoints.</p>
      ) : (
        <>
          {canWrite ? (
            <form onSubmit={handleCreate} noValidate className="space-y-3">
              <Field
                appearance="outlined"
                label="Endpoint URL"
                name="webhookUrl"
                type="url"
                placeholder="https://api.example.com/webhooks/aegora"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                readOnly={busy}
              />
              <div className="flex flex-wrap gap-2">
                {ALL_EVENTS.map((evt) => {
                  const checked = selectedEvents.includes(evt);
                  return (
                    <label
                      key={evt}
                      className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-ink/10 bg-surface px-2.5 py-1 text-xs font-medium text-ink"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={busy}
                        onChange={() => toggleEvent(evt)}
                      />
                      {evt}
                    </label>
                  );
                })}
              </div>
              <Button type="submit" disabled={busy}>
                {busy ? "Adding…" : "Add webhook"}
              </Button>
            </form>
          ) : null}

          {revealed ? (
            <Notice tone="success">
              <p className="font-semibold">Copy this signing secret now — it will not be shown again:</p>
              <code className="mt-1 block break-all rounded bg-surface px-2 py-1 text-xs">{revealed.secret}</code>
            </Notice>
          ) : null}

          {testNotice ? <Notice tone={testNotice.tone}>{testNotice.text}</Notice> : null}

          {error ? <Notice tone="danger">{error}</Notice> : null}

          {loading ? (
            <p className="text-sm text-brand-muted">Loading webhooks…</p>
          ) : hooks.length === 0 ? (
            <p className="text-sm text-brand-muted">No webhooks registered yet.</p>
          ) : (
            <ul className="divide-y divide-ink/10 border-t border-ink/10">
              {hooks.map((hook) => (
                <li key={hook.id} className="flex flex-wrap items-center gap-2 py-2.5 text-sm">
                  {/* Full width: the card is one half of a column, too narrow for text and buttons side by side. */}
                  <div className="min-w-0 basis-full">
                    <p className="truncate font-mono text-xs font-semibold text-ink">{hook.url}</p>
                    <p className="break-words text-xs text-brand-muted">{hook.events.join(", ")}</p>
                  </div>
                  <StatusBadge tone={hook.active ? "success" : "neutral"}>
                    {hook.active ? "Active" : "Paused"}
                  </StatusBadge>
                  <Button
                    type="button"
                    variant="secondary"
                    aria-expanded={openId === hook.id}
                    onClick={() => setOpenId((id) => (id === hook.id ? null : hook.id))}
                  >
                    {openId === hook.id ? "Hide deliveries" : "Deliveries"}
                  </Button>
                  {canWrite ? (
                    <>
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={busy}
                        onClick={() => void handleTest(hook.id)}
                      >
                        Test
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={busy}
                        onClick={() => void handleDelete(hook.id)}
                      >
                        Remove
                      </Button>
                    </>
                  ) : null}
                  {openId === hook.id ? (
                    <WebhookDeliveries api={api} webhookId={hook.id} canWrite={canWrite} />
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
