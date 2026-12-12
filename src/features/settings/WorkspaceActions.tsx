"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { ApiClient, ApiClientError } from "@/lib/api/client";
import { validateWorkspaceName, WORKSPACE_NAME_MAX_LENGTH } from "@/features/dashboard/workspaceNameSuggestion";

export function WorkspaceActions({
  workspaceId,
  workspaceName,
}: {
  workspaceId: string;
  workspaceName: string;
}) {
  const router = useRouter();
  const api = useMemo(() => new ApiClient({ workspaceId }), [workspaceId]);

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(workspaceName);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  async function handleRename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const check = validateWorkspaceName(name);
    if (!check.ok) {
      setFeedback({ tone: "danger", text: check.message });
      return;
    }
    if (check.value === workspaceName) {
      setEditing(false);
      setFeedback(null);
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await api.renameWorkspace(check.value);
      setEditing(false);
      setFeedback({ tone: "success", text: `Workspace renamed to "${check.value}".` });
      router.refresh();
    } catch (error) {
      const text =
        error instanceof ApiClientError || error instanceof Error
          ? error.message
          : "Could not rename the workspace.";
      setFeedback({ tone: "danger", text });
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      await api.deleteWorkspace();
      router.push("/overview");
      router.refresh();
    } catch (error) {
      const text =
        error instanceof ApiClientError || error instanceof Error
          ? error.message
          : "Could not delete the workspace.";
      setFeedback({ tone: "danger", text });
      setConfirmDelete(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-5 space-y-3 border-t border-ink/10 pt-4">
      {editing ? (
        <form noValidate onSubmit={handleRename} className="space-y-3">
          <Field
            appearance="outlined"
            label="Workspace name"
            name="workspaceName"
            type="text"
            maxLength={WORKSPACE_NAME_MAX_LENGTH}
            value={name}
            onChange={(event) => setName(event.target.value)}
            readOnly={busy}
            required
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy}>
              {busy ? "Saving…" : "Save name"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => {
                setEditing(false);
                setName(workspaceName);
                setFeedback(null);
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : confirmDelete ? (
        <div className="space-y-3 rounded-xl border border-bad/25 bg-bad-soft/60 p-3.5">
          <p className="text-sm text-ink">
            Delete <span className="font-semibold">{workspaceName}</span>? This cannot be undone.
            Workspaces that still have agents cannot be deleted.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="danger" disabled={busy} onClick={handleDelete}>
              {busy ? "Deleting…" : "Confirm delete"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => setConfirmDelete(false)}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setName(workspaceName);
              setEditing(true);
              setFeedback(null);
            }}
          >
            Rename workspace
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setConfirmDelete(true);
              setFeedback(null);
            }}
          >
            Delete workspace
          </Button>
        </div>
      )}

      {feedback ? (
        <Notice tone={feedback.tone}>{feedback.text}</Notice>
      ) : null}
    </div>
  );
}
