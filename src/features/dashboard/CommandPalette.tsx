"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { hardNavigate } from "@/components/ui/HardLink";
import { usePendingApprovals } from "@/features/approvals/approvalsStore";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import { searchGlossary } from "@/lib/domain/searchGlossary";
import type { SessionRole } from "@/lib/auth/types";
import { NavIcon } from "./NavIcon";
import { visibleNav } from "./nav";
import { workspaceCommands, type PaletteCommand as Command } from "./workspaceCommands";

type Result =
  | { kind: "page"; id: string; command: Command }
  | { kind: "glossary"; id: string; term: string; meaning: string };

/** Extra words people might type, so "limits" finds Policies and "ledger" finds Transactions. */
const KEYWORDS: Record<string, string> = {
  "/overview": "home dashboard summary today",
  "/agents": "bots wallet pause resume revoke",
  "/policies": "policies spending rules limits budget threshold",
  "/approvals": "review pending decide approve reject queue",
  "/services": "services catalog providers marketplace reliability health success rate incidents",
  "/transactions": "transactions ledger payments history requests audit",
  "/trust": "audit risk events evidence anchored",
  "/status": "status health ops gas balance wallet rpc chain sync uncertain monitoring",
  "/settings": "workspace account profile",
};

/**
 * Ctrl/Cmd+K jump menu. Built on the native <dialog>, which gives focus trapping, Esc to close
 * and an inert background for free. Navigation only: it never performs a financial action.
 */
export function CommandPalette({
  role,
  canCreateWorkspace = false,
}: {
  role: SessionRole;
  /** Organization (OIDC) sign-ins only; demo sessions cannot create workspaces. */
  canCreateWorkspace?: boolean;
}) {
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
    pages.push(...workspaceCommands(canCreateWorkspace));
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
  }, [waiting, role, canCreateWorkspace]);

  const results = useMemo<Result[]>(() => {
    const q = query.trim().toLowerCase();
    const pages = (q
      ? commands.filter((c) => `${c.label} ${c.hint} ${c.keywords}`.toLowerCase().includes(q))
      : commands
    ).map((command): Result => ({ kind: "page", id: command.id, command }));
    const terms = searchGlossary(query).map(
      (hit): Result => ({ kind: "glossary", id: `glossary:${hit.id}`, term: hit.term, meaning: hit.meaning }),
    );
    return [...pages, ...terms];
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

  const go = (result: Result | undefined) => {
    if (!result) return;
    dialog.current?.close();
    if (result.kind === "page") hardNavigate(result.command.href);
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
            aria-label="Search pages and glossary"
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
            Nothing matches “{query}”. Try Approvals, Agents, Policies or a word like “policy”.
          </p>
        ) : (
          <ul id={listId} role="listbox" aria-label="Results" className="max-h-80 overflow-y-auto p-2">
            {results.map((result, i) => {
              const active = i === selected;
              const base = `flex cursor-pointer gap-3 rounded-lg px-3 text-sm ${
                active ? "bg-brand-lilac-soft text-brand-indigo" : "text-ink"
              }`;
              if (result.kind === "glossary") {
                return (
                  <li
                    key={result.id}
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={active}
                    onClick={() => go(result)}
                    onMouseMove={() => setIndex(i)}
                    className={`${base} items-start py-2.5`}
                  >
                    <span
                      aria-hidden="true"
                      className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-ice text-xs font-bold text-brand-indigo"
                    >
                      ?
                    </span>
                    <span className="min-w-0">
                      <span className="block">
                        {result.term}
                        <span className="ml-2 text-xs text-brand-muted">Glossary</span>
                      </span>
                      <span className="block text-xs text-brand-muted">{result.meaning}</span>
                    </span>
                  </li>
                );
              }
              const command = result.command;
              return (
                <li
                  key={result.id}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={active}
                  onClick={() => go(result)}
                  onMouseMove={() => setIndex(i)}
                  className={`${base} min-h-11 items-center`}
                >
                  <span className={command.attention ? "text-warn-ink" : "text-brand-indigo"}>
                    <NavIcon name={command.icon} />
                  </span>
                  <span className={command.attention ? "font-semibold" : ""}>{command.label}</span>
                  <span className="ml-auto text-xs text-brand-muted">{command.hint}</span>
                </li>
              );
            })}
          </ul>
        )}

        <p className="border-t border-ink/5 bg-brand-pearl px-4 py-2 text-xs text-brand-muted">
          Up and down to move, Enter to open a page or close a glossary entry, Esc to close.
        </p>
      </dialog>
    </>
  );
}
