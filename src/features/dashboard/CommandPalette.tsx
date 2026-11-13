"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { usePendingApprovals } from "@/features/approvals/approvalsStore";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import { NavIcon } from "./NavIcon";
import { visibleNav, type NavIconName } from "./nav";

type Command = {
  id: string;
  label: string;
  hint: string;
  href: string;
  icon: NavIconName;
  keywords: string;
  attention?: boolean;
};

/** Extra words people might type, so "limits" finds Policies and "ledger" finds Transactions. */
const KEYWORDS: Record<string, string> = {
  "/overview": "home dashboard summary today",
  "/agents": "bots wallet pause resume revoke",
  "/policies": "policies spending rules limits budget threshold",
  "/approvals": "review pending decide approve reject queue",
  "/services": "services catalog providers marketplace reliability health success rate incidents",
  "/transactions": "transactions ledger payments history requests audit",
  "/trust": "audit risk events evidence anchored",
  "/settings": "workspace account profile",
};

/**
 * Ctrl/Cmd+K jump menu. Built on the native <dialog>, which gives focus trapping, Esc to close
 * and an inert background for free. Navigation only: it never performs a financial action.
 */
export function CommandPalette({ role }: { role: SessionRole }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const waiting = usePendingApprovals().length;
  const listId = useId();

  const commands = useMemo<Command[]>(() => {
    const pages: Command[] = visibleNav(role).map((item) => ({
      id: item.href,
      label: item.label,
      hint: item.group,
      href: item.href,
      icon: item.icon,
      keywords: KEYWORDS[item.href] ?? "",
    }));
    if (waiting === 0 || !can(role, WorkspacePermissions.APPROVALS_READ)) return pages;
    return [
      {
        id: "review-waiting",
        label: `Review ${waiting} waiting approval${waiting === 1 ? "" : "s"}`,
        hint: "Needs a decision",
        href: "/approvals",
        icon: "approvals",
        keywords: "pending decide",
        attention: true,
      },
      ...pages,
    ];
  }, [waiting, role]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((c) => `${c.label} ${c.hint} ${c.keywords}`.toLowerCase().includes(q));
  }, [commands, query]);

  const selected = Math.min(index, Math.max(results.length - 1, 0));

  const openPalette = useCallback(() => {
    setQuery("");
    setIndex(0);
    dialog.current?.showModal();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (dialog.current?.open) dialog.current.close();
        else openPalette();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openPalette]);

  const go = (command: Command | undefined) => {
    if (!command) return;
    dialog.current?.close();
    router.push(command.href);
  };

  return (
    <>
      <button
        type="button"
        onClick={openPalette}
        aria-label="Jump to a page"
        className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-ink/5 bg-white/70 px-3 text-sm text-brand-muted transition duration-150 hover:bg-white hover:text-brand-indigo active:scale-[0.98]"
      >
        <svg
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4 4" />
        </svg>
        <span className="hidden min-[520px]:inline">Jump to</span>
        <kbd className="hidden rounded border border-ink/5 bg-brand-pearl px-1.5 py-0.5 font-body text-xs text-brand-muted md:inline">
          Ctrl K
        </kbd>
      </button>

      <dialog
        ref={dialog}
        aria-label="Jump to a page"
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current?.close();
        }}
        className="palette m-auto mt-[12vh] w-[min(36rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-transparent bg-white p-0 text-ink shadow-[0_30px_80px_#192b7855] backdrop:bg-ink/40"
      >
        <div className="border-b border-ink/5 p-3">
          <input
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={results.length > 0 ? `${listId}-${selected}` : undefined}
            aria-label="Search pages and actions"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setIndex(0);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setIndex((selected + 1) % Math.max(results.length, 1));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setIndex((selected - 1 + results.length) % Math.max(results.length, 1));
              } else if (event.key === "Enter") {
                event.preventDefault();
                go(results[selected]);
              }
            }}
            placeholder="Where do you want to go?"
            autoComplete="off"
            className="h-11 w-full rounded-lg bg-brand-pearl px-3 text-base text-ink placeholder:text-brand-muted"
          />
        </div>

        {results.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-brand-muted">
            Nothing matches “{query}”. Try Approvals, Agents or Policies.
          </p>
        ) : (
          <ul id={listId} role="listbox" aria-label="Results" className="max-h-80 overflow-y-auto p-2">
            {results.map((command, i) => (
              <li
                key={command.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === selected}
                onClick={() => go(command)}
                onMouseMove={() => setIndex(i)}
                className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm ${
                  i === selected ? "bg-brand-lilac-soft text-brand-indigo" : "text-ink"
                }`}
              >
                <span className={command.attention ? "text-warn-ink" : "text-brand-indigo"}>
                  <NavIcon name={command.icon} />
                </span>
                <span className={command.attention ? "font-semibold" : ""}>{command.label}</span>
                <span className="ml-auto text-xs text-brand-muted">{command.hint}</span>
              </li>
            ))}
          </ul>
        )}

        <p className="border-t border-ink/5 bg-brand-pearl px-4 py-2 text-xs text-brand-muted">
          Up and down to move, Enter to open, Esc to close.
        </p>
      </dialog>
    </>
  );
}
