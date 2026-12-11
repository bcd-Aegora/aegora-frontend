"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Button, Field, Notice, StatusBadge } from "@/components/ui";
import { ApiClient, ApiClientError } from "@/lib/api/client";

type KeyItem = {
  id: string;
  name: string;
  agentId: string | null;
  keyPrefix: string;
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
};

export function ApiKeysSection({
  workspaceId,
  live,
  canWrite,
  agentId,
}: {
  workspaceId: string;
  live: boolean;
  canWrite: boolean;
  agentId?: string;
}) {
  const api = useMemo(() => new ApiClient({ workspaceId }), [workspaceId]);
  const [keys, setKeys] = useState<KeyItem[]>([]);
  const [loading, setLoading] = useState(live);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);

  useEffect(() => {
    if (!live) return;
    let cancelled = false;
    api
      .listApiKeys()
      .then((rows) => {
        if (!cancelled) setKeys(rows);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load API keys.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [api, live]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !live) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Give the API key a name.");
      return;
    }
    setBusy(true);
    setError(null);
    setRevealedSecret(null);
    try {
      const created = await api.createApiKey({
        name: trimmed,
        agentId: agentId || null,
      });
      setKeys((prev) => [created, ...prev]);
      setRevealedSecret(created.secretKey);
      setName("");
    } catch (err) {
      setError(err instanceof ApiClientError || err instanceof Error ? err.message : "Could not create key.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRevoke(id: string) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await api.revokeApiKey(id);
      setKeys((prev) =>
        prev.map((k) => (k.id === id ? { ...k, revokedAt: new Date().toISOString() } : k)),
      );
    } catch (err) {
      setError(err instanceof ApiClientError || err instanceof Error ? err.message : "Could not revoke key.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="glass-thin space-y-4 rounded-2xl p-5">
      <div>
        <h3 className="font-display text-base font-semibold tracking-tight text-brand-indigo">API keys</h3>
        <p className="mt-1 text-sm text-brand-muted">
          Scoped keys for agent backends. Secrets are hashed on the server and shown once at creation.
        </p>
      </div>

      {!live ? (
        <p className="text-sm text-brand-muted">Connect a live backend to create and manage API keys.</p>
      ) : (
        <>
          {canWrite ? (
            <form onSubmit={handleCreate} noValidate className="flex flex-wrap items-end gap-2">
              <div className="min-w-[12rem] flex-1">
                <Field
                  appearance="outlined"
                  label="Key name"
                  name="apiKeyName"
                  type="text"
                  placeholder="e.g. Trading bot prod"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  readOnly={busy}
                />
              </div>
              <Button type="submit" disabled={busy}>
                {busy ? "Creating…" : "Create key"}
              </Button>
            </form>
          ) : null}

          {revealedSecret ? (
            <Notice tone="success">
              <p className="font-semibold">Copy this secret now — it will not be shown again:</p>
              <code className="mt-1 block break-all rounded bg-surface px-2 py-1 text-xs">{revealedSecret}</code>
            </Notice>
          ) : null}

          {error ? <Notice tone="danger">{error}</Notice> : null}

          {loading ? (
            <p className="text-sm text-brand-muted">Loading keys…</p>
          ) : keys.length === 0 ? (
            <p className="text-sm text-brand-muted">No API keys created yet.</p>
          ) : (
            <ul className="divide-y divide-ink/10 border-t border-ink/10">
              {keys.map((key) => (
                <li key={key.id} className="flex flex-wrap items-center gap-2 py-2.5 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-ink">{key.name}</p>
                    <p className="font-mono text-xs text-brand-muted">{key.keyPrefix}…</p>
                  </div>
                  <StatusBadge tone={key.revokedAt ? "neutral" : "success"}>
                    {key.revokedAt ? "Revoked" : "Active"}
                  </StatusBadge>
                  {canWrite && !key.revokedAt ? (
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={busy}
                      onClick={() => void handleRevoke(key.id)}
                    >
                      Revoke
                    </Button>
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
