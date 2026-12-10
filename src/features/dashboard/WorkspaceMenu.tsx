"use client";

import Link from "@/components/ui/HardLink";
import { useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import { Notice } from "@/components/ui/Notice";
import { ApiClient } from "@/lib/api/client";
import type { ApiWorkspaceSummary } from "@/lib/api/types";
import { switchWorkspaceAction } from "@/lib/auth/switch-workspace-action";
import {
  isAtWorkspaceLimit,
  workspaceQuotaLine,
  workspaceRoleLabel,
  type WorkspaceQuota,
} from "@/features/onboarding/workspaceQuota";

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
 * Topbar workspace control: switch memberships, or open /workspaces/new to create another (OIDC).
 * The owned count and limit load when the menu opens; the API still enforces the limit.
 */
export function WorkspaceMenu({ currentId, currentName, workspaces }: Props) {
  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quota, setQuota] = useState<WorkspaceQuota | null>(null);
  const [pending, startTransition] = useTransition();
  const api = useMemo(() => new ApiClient({ workspaceId: currentId }), [currentId]);
  const atLimit = quota ? isAtWorkspaceLimit(quota) : false;

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    api
      .getWorkspaceQuota()
      .then((next) => {
        if (!cancelled) setQuota(next);
      })
      .catch(() => {
        // The count is a hint only. Without it the create link stays available and the API decides.
      });
    return () => {
      cancelled = true;
    };
  }, [open, api]);

  function close() {
    setOpen(false);
    setError(null);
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
                          <span className="shrink-0 text-xs font-normal text-brand-muted">
                            {workspaceRoleLabel(workspace.role)}
                          </span>
                          {selected ? <Check /> : <span aria-hidden="true" className="w-4 shrink-0" />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <div className="border-t border-ink/5 pt-1">
                  {atLimit ? (
                    <p
                      aria-disabled="true"
                      className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-semibold text-brand-muted"
                    >
                      <span aria-hidden="true" className="text-base leading-none">
                        +
                      </span>
                      Create workspace
                      <span className="ml-auto text-xs font-normal">Limit reached</span>
                    </p>
                  ) : (
                    <Link
                      href="/workspaces/new"
                      onClick={close}
                      className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-sm font-semibold text-brand-indigo hover:bg-[var(--surface-hover)]"
                    >
                      <span aria-hidden="true" className="text-base leading-none">
                        +
                      </span>
                      Create workspace…
                    </Link>
                  )}
                  {quota ? (
                    <p className="px-2.5 pt-0.5 pb-1.5 text-xs leading-snug text-brand-muted">
                      {atLimit
                        ? "You own the most workspaces allowed. Contact support to raise the limit."
                        : workspaceQuotaLine(quota)}
                    </p>
                  ) : null}
                </div>
                {error ? (
                  <Notice tone="danger" className="!mt-1 !bg-bad-soft !shadow-none">
                    {error}
                  </Notice>
                ) : null}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
