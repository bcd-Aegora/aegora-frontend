"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Button, Field, Notice, StatusBadge } from "@/components/ui";
import { ApiClient, ApiClientError } from "@/lib/api/client";
import {
  API_KEY_SCOPES,
  DEFAULT_API_KEY_SCOPES,
  type ApiKeyScope,
} from "./api-key-scopes";

type KeyItem = {
  id: string;
  name: string;
  agentId: string | null;
  scopes: string[];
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
  const [selectedScopes, setSelectedScopes] = useState<ApiKeyScope[]>([...DEFAULT_API_KEY_SCOPES]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<{ id: string; secret: string } | null>(null);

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

  function toggleScope(scope: ApiKeyScope) {
    setSelectedScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope],
    );
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !live) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Give the API key a name.");
      return;
    }
    if (selectedScopes.length === 0) {
      setError("Choose at least one scope.");
      return;
    }
    setBusy(true);
    setError(null);
    setRevealed(null);
    try {
      const created = await api.createApiKey({
        name: trimmed,
        agentId: agentId || null,
        scopes: selectedScopes,
      });
      setKeys((prev) => [created, ...prev]);
      setRevealed({ id: created.id, secret: created.secretKey });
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
      // A revoked key's secret is useless, so stop showing it.
      setRevealed((prev) => (prev?.id === id ? null : prev));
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
          Scoped keys for agent backends. A key carries only the scopes you pick and never approves payments or
          manages members. Secrets are hashed on the server and shown once at creation.
        </p>
      </div>

      {!live ? (
        <p className="text-sm text-brand-muted">Connect a live backend to create and manage API keys.</p>
      ) : (
        <>
          {canWrite ? (
            <form onSubmit={handleCreate} noValidate className="space-y-3">
              <div className="min-w-[12rem] max-w-md">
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
              <fieldset className="flex flex-wrap gap-2" disabled={busy}>
                <legend className="sr-only">Scopes</legend>
                {API_KEY_SCOPES.map((scope) => {
                  const checked = selectedScopes.includes(scope.value);
                  return (
                    <label
                      key={scope.value}
                      title={scope.hint}
                      className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-ink/10 bg-surface px-2.5 py-1 text-xs font-medium text-ink"
                    >
                      <input type="checkbox" checked={checked} onChange={() => toggleScope(scope.value)} />
                      {scope.label}
                      <span className="font-mono text-[10px] text-brand-muted">{scope.value}</span>
                    </label>
                  );
                })}
              </fieldset>
              <Button type="submit" disabled={busy}>
                {busy ? "Creating…" : "Create key"}
              </Button>
            </form>
          ) : null}

          {revealed ? (
            <Notice tone="success">
              <p className="font-semibold">Copy this secret now — it will not be shown again:</p>
              <code className="mt-1 block break-all rounded bg-surface px-2 py-1 text-xs">{revealed.secret}</code>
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
                    <p className="text-xs text-brand-muted">
                      {key.scopes.length > 0 ? key.scopes.join(", ") : "No scopes"}
                      {key.agentId ? ` · bound to agent ${key.agentId}` : ""}
                    </p>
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
