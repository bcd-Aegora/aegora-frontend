"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { moveIndex, typeaheadIndex } from "./menuNav";

/**
 * `description` is a second line under the label, for choices whose name does not explain them.
 * `icon` is a decorative mark before the label.
 */
export type MenuOption<T extends string> = { value: T; label: string; description?: string; icon?: ReactNode };

type Props<T extends string> = {
  /** Names the control, e.g. "Sort". Shown on the pill as "Sort: Recently changed". */
  label: string;
  value: T;
  options: readonly MenuOption<T>[];
  onChange: (value: T) => void;
  icon?: ReactNode;
  /** Keep the label for screen readers only, for when the icon already says what the pill is. */
  hideLabel?: boolean;
  /** "pill" matches filter chips; "control" matches the square buttons in the console header. */
  shape?: "pill" | "control";
  /** A visible title for the open menu. */
  heading?: string;
  /** A short caveat under the options. */
  footnote?: string;
  /** While set, shown in place of the value and the menu will not open. The button keeps focus. */
  busyLabel?: string;
  /** Which edge of the pill the menu lines up with. */
  align?: "left" | "right";
  className?: string;
};

/** How long typed letters keep counting as one search before the buffer resets. */
const TYPEAHEAD_RESET_MS = 600;

const SHAPE = {
  pill: "rounded-full border-transparent bg-[color-mix(in_srgb,var(--surface)_78%,transparent)] px-4 shadow-[inset_0_1px_0_#ffffffcc,0_1px_2px_#192b7812]",
  control:
    "rounded-xl border border-[#192b7812] bg-[var(--surface)] px-3 shadow-[0_1px_2px_#192b7814] hover:bg-[var(--surface-hover)]",
} as const;

function Check() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
  );
}

/**
 * A pill that opens a small listbox. Native <select> cannot be styled to match the chips, so this
 * follows the WAI-ARIA listbox pattern: focus moves to the list, arrows/Home/End move the highlight,
 * Enter or Space picks, Escape closes and returns focus to the pill, and letters jump by label.
 * Menus with descriptions are wider, so under 640px they pin to the screen edge instead of overflowing it.
 */
export function MenuSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  icon,
  hideLabel = false,
  align = "left",
  className = "",
  shape = "pill",
  heading,
  footnote,
  busyLabel,
}: Props<T>) {
  const id = useId();
  const listId = `${id}-list`;
  const headingId = `${id}-heading`;
  const footnoteId = `${id}-footnote`;
  const [open, setOpen] = useState(false);
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const [active, setActive] = useState(selectedIndex);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", timer: 0 });

  const busy = busyLabel !== undefined;
  const detailed = options.some((option) => option.description);

  const openMenu = () => {
    if (busy) return;
    setActive(selectedIndex);
    setOpen(true);
  };
  const closeMenu = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  };
  const choose = (index: number) => {
    const option = options[index];
    if (option) onChange(option.value);
    closeMenu(true);
  };

  // Focus lives on the list while it is open so the arrow keys work.
  useEffect(() => {
    if (open) listRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  useEffect(() => {
    const pending = typed.current;
    return () => window.clearTimeout(pending.timer);
  }, []);

  const onListKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const { key } = event;
    if (key === "ArrowDown" || key === "ArrowUp" || key === "Home" || key === "End") {
      event.preventDefault();
      setActive((current) => moveIndex(current, key, options.length));
    } else if (key === "Enter" || key === " ") {
      event.preventDefault();
      choose(active);
    } else if (key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeMenu(true);
    } else if (key === "Tab") {
      setOpen(false);
    } else if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      window.clearTimeout(typed.current.timer);
      typed.current.text += key;
      typed.current.timer = window.setTimeout(() => {
        typed.current.text = "";
      }, TYPEAHEAD_RESET_MS);
      const match = typeaheadIndex(
        options.map((option) => option.label),
        typed.current.text,
        active,
      );
      if (match >= 0) setActive(match);
    }
  };

  const current = options[selectedIndex];

  return (
    <div ref={rootRef} className={`relative ${className}`.trim()}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-disabled={busy || undefined}
        aria-busy={busy || undefined}
        onClick={() => (open ? closeMenu(false) : openMenu())}
        onKeyDown={(event) => {
          if (!open && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
            event.preventDefault();
            openMenu();
          }
        }}
        className={`inline-flex min-h-11 w-full items-center gap-2 border text-sm text-brand-indigo transition hover:brightness-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-indigo aria-disabled:cursor-wait aria-disabled:opacity-60 md:min-h-10 ${SHAPE[shape]}`.trim()}
      >
        {icon ? (
          <span aria-hidden="true" className="shrink-0 text-brand-muted">
            {icon}
          </span>
        ) : null}
        <span className="min-w-0 flex-1 truncate text-left">
          <span className={hideLabel ? "sr-only" : "text-brand-muted"}>{label}: </span>
          <span className="font-semibold">{busyLabel ?? current?.label}</span>
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className={`h-4 w-4 shrink-0 text-brand-muted transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m4 6 4 4 4-4" />
        </svg>
      </button>

      {open ? (
        <div
          className={`absolute z-30 mt-2 min-w-full rounded-2xl border border-[#192b7814] bg-[color-mix(in_srgb,var(--surface)_94%,#ffffff)] p-1.5 shadow-[var(--shadow-raise-3)] backdrop-blur-md motion-safe:animate-[pop_160ms_var(--ease)_both] ${
            detailed
              ? "w-64 max-sm:fixed max-sm:!right-3 max-sm:!left-auto max-sm:min-w-0"
              : "w-max max-w-[min(20rem,calc(100vw-2rem))]"
          } ${align === "right" ? "right-0" : "left-0"}`}
        >
          {heading ? (
            <p id={headingId} className="px-3 pt-1.5 pb-1.5 text-xs font-semibold text-brand-muted">
              {heading}
            </p>
          ) : null}
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            tabIndex={-1}
            aria-label={heading ? undefined : label}
            aria-labelledby={heading ? headingId : undefined}
            aria-describedby={footnote ? footnoteId : undefined}
            aria-activedescendant={`${id}-opt-${active}`}
            onKeyDown={onListKeyDown}
            className="outline-none"
          >
            {options.map((option, index) => {
              const selected = option.value === value;
              const optionId = `${id}-opt-${index}`;
              return (
                <li
                  key={option.value}
                  id={optionId}
                  role="option"
                  aria-selected={selected}
                  aria-labelledby={`${optionId}-label`}
                  aria-describedby={option.description ? `${optionId}-description` : undefined}
                  onPointerEnter={() => setActive(index)}
                  onClick={() => choose(index)}
                  className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 text-sm text-ink transition-colors md:min-h-10 ${
                    index === active ? "bg-brand-ice text-brand-indigo" : "hover:bg-brand-ice/70"
                  } ${option.description ? "py-1.5" : ""}`}
                >
                  {option.icon ? (
                    <span aria-hidden="true" className="shrink-0">
                      {option.icon}
                    </span>
                  ) : null}
                  <span className="min-w-0 flex-1">
                    <span id={`${optionId}-label`} className={`block ${selected ? "font-semibold" : ""}`}>
                      {option.label}
                    </span>
                    {option.description ? (
                      <span id={`${optionId}-description`} className="block text-xs leading-snug text-brand-muted">
                        {option.description}
                      </span>
                    ) : null}
                  </span>
                  {selected ? <Check /> : null}
                </li>
              );
            })}
          </ul>
          {footnote ? (
            <p id={footnoteId} className="mt-1.5 border-t border-ink/10 px-3 pt-2 pb-1 text-xs text-brand-muted">
              {footnote}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
