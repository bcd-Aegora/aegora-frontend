"use client";

import { useEffect, useId, useRef } from "react";
import { SearchIcon } from "./icons";

type Props = {
  /** Names the field for screen readers. There is no visible label: the icon and placeholder carry it. */
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
};

/** True when a key press is going into something the user is typing in. */
function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

/**
 * The console's one search field: pill shape, leading icon, "/" to focus from anywhere on the page,
 * Escape or × to clear. Every list page calls this so search behaves the same everywhere.
 */
export function SearchBox({ label, value, onChange, placeholder, className = "" }: Props) {
  const id = useId();
  const ref = useRef<HTMLInputElement>(null);

  // "/" jumps to search, as on most dashboards, unless the user is already typing somewhere.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTypingTarget(event.target)) return;
      event.preventDefault();
      ref.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className={`relative min-w-0 ${className}`.trim()}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-brand-muted">
        <SearchIcon />
      </span>
      <input
        ref={ref}
        id={id}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && value !== "") {
            event.preventDefault();
            onChange("");
          }
        }}
        placeholder={placeholder}
        autoComplete="off"
        className="ui-field min-h-11 w-full rounded-full border border-transparent bg-[color-mix(in_srgb,var(--surface)_70%,transparent)] pr-11 pl-10 text-base text-ink shadow-[inset_0_1px_2px_#192b7810] outline-none transition focus:border-transparent focus:shadow-[0_0_0_3px_#5267ba24] sm:text-sm md:min-h-10 [&::-webkit-search-cancel-button]:appearance-none"
      />
      {value !== "" ? (
        <button
          type="button"
          onClick={() => {
            onChange("");
            ref.current?.focus();
          }}
          aria-label="Clear search"
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-full text-lg text-brand-muted transition hover:text-brand-indigo"
        >
          <span aria-hidden="true">×</span>
        </button>
      ) : (
        <kbd
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3.5 hidden -translate-y-1/2 rounded-md border border-transparent bg-white/80 px-1.5 font-mono text-[0.7rem] text-brand-muted md:block"
        >
          /
        </kbd>
      )}
    </div>
  );
}
