"use client";

import { useId, useRef, useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import type { ApiWorkspaceSummary } from "@/lib/api/types";
import { createWorkspaceAction } from "@/lib/auth/create-workspace-action";
import { switchWorkspaceAction } from "@/lib/auth/switch-workspace-action";

type Props = {
  currentId: string;
  currentName: string;
  workspaces: ApiWorkspaceSummary[];
};

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className={`h-3.5 w-3.5 shrink-0 text-brand-muted transition-transform ${open ? "rotate-180" : ""}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m4 6 4 4 4-4" />
    </svg>
  );
}

function Check() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="h-4 w-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
  );
}

/**
 * Topbar workspace control: switch memberships or create another workspace (OIDC).
 */
export function WorkspaceMenu({ currentId, currentName, workspaces }: Props) {
  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"list" | "create">("list");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function close() {
    setOpen(false);
    setMode("list");
    setError(null);
    setName("");
  }

  function onSwitch(workspaceId: string) {
    if (workspaceId === currentId) {
      close();
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await switchWorkspaceAction(workspaceId);
      if (!result.ok) setError(result.message);
    });
  }

  function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setError(null);
    startTransition(async () => {
      const result = await createWorkspaceAction(formData);
      if (!result.ok) setError(result.message);
    });
  }

  return (
    <div className="relative min-w-0">
      <button
        ref={triggerRef}
        type="button"
        className="flex max-w-full min-w-0 items-center gap-1.5 rounded-lg px-1.5 py-1 text-left transition-colors hover:bg-[color-mix(in_srgb,var(--surface)_70%,transparent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--brand-indigo)_35%,transparent)]"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        disabled={pending}
        onClick={() => {
          if (open) close();
          else setOpen(true);
        }}
      >
        <span className="truncate text-sm font-semibold tracking-tight text-brand-indigo">
          {currentName}
        </span>
        <Chevron open={open} />
      </button>

      {open ? (
        <>
          <button
            type="button"
            className="fixed inset-0 z-40 cursor-default bg-transparent"
            aria-label="Close workspace menu"
            onClick={close}
          />
          <div
            id={panelId}
            role="dialog"
            aria-label="Workspaces"
            className="absolute left-0 top-[calc(100%+0.4rem)] z-50 w-[min(100vw-2rem,18.5rem)] rounded-2xl border border-[#192b7812] bg-[var(--surface)] p-2 shadow-[0_12px_40px_#192b7820]"
          >
            {mode === "list" ? (
              <div className="space-y-1">
                <p className="px-2.5 py-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-brand-muted">
                  Workspaces
                </p>
                <ul className="max-h-56 space-y-0.5 overflow-y-auto" role="listbox" aria-label="Your workspaces">
                  {workspaces.map((workspace) => {
                    const selected = workspace.id === currentId;
                    return (
                      <li key={workspace.id} role="option" aria-selected={selected}>
                        <button
                          type="button"
                          disabled={pending}
                          className={`flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-sm transition-colors ${
                            selected
                              ? "bg-[color-mix(in_srgb,var(--brand-indigo)_8%,transparent)] font-semibold text-brand-indigo"
                              : "text-brand-indigo hover:bg-[var(--surface-hover)]"
                          }`}
                          onClick={() => onSwitch(workspace.id)}
                        >
                          <span className="min-w-0 flex-1 truncate">{workspace.name}</span>
                          {selected ? <Check /> : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <div className="border-t border-ink/5 pt-1">
                  <button
                    type="button"
                    disabled={pending}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-sm font-semibold text-brand-indigo hover:bg-[var(--surface-hover)]"
                    onClick={() => {
                      setMode("create");
                      setError(null);
                    }}
                  >
                    <span aria-hidden="true" className="text-base leading-none">
                      +
                    </span>
                    Create workspace…
                  </button>
                </div>
                {error ? (
                  <Notice tone="danger" className="!mt-1 !bg-bad-soft !shadow-none">
                    {error}
                  </Notice>
                ) : null}
              </div>
            ) : (
              <form className="space-y-3 p-1.5" onSubmit={onCreate}>
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <p className="text-sm font-semibold text-brand-indigo">New workspace</p>
                  <button
                    type="button"
                    className="text-xs font-semibold text-brand-muted hover:text-brand-indigo"
                    disabled={pending}
                    onClick={() => {
                      setMode("list");
                      setError(null);
                    }}
                  >
                    Back
                  </button>
                </div>
                <Field
                  appearance="outlined"
                  label="Workspace name"
                  name="name"
                  type="text"
                  autoComplete="organization"
                  placeholder="Northwind finance"
                  hint="You will be the owner"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  readOnly={pending}
                />
                {error ? (
                  <Notice tone="danger" className="!bg-bad-soft !shadow-none">
                    {error}
                  </Notice>
                ) : null}
                <Button type="submit" disabled={pending} className="min-h-11 w-full">
                  {pending ? "Creating…" : "Create workspace"}
                </Button>
              </form>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
