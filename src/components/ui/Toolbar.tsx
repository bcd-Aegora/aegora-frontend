"use client";

import type { ReactNode } from "react";

/** The frosted panel every list page puts its search, filters and sort in. */
export function Toolbar({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`glass flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-[1.5rem] p-3 sm:p-4 ${className}`.trim()}
    >
      {children}
    </div>
  );
}

/** Text button shown next to the filters once something is narrowing the list. */
export function ClearFilters({ onClick, children = "Clear filters" }: { onClick: () => void; children?: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-11 rounded-md px-1 text-sm font-semibold text-brand-indigo underline-offset-4 hover:underline md:min-h-10"
    >
      {children}
    </button>
  );
}

/** A filter chip that is either on or off, styled to sit beside FilterChips. */
export function ToggleChip({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm transition md:min-h-10 ${
        pressed
          ? "ui-selected-fill border-transparent bg-[var(--brand-fill)] font-semibold text-[var(--brand-on-fill)] shadow-[inset_0_1px_0_#ffffff33,0_10px_20px_-10px_#192b7875]"
          : "glass border-transparent text-brand-indigo hover:brightness-[1.02]"
      }`}
    >
      {children}
    </button>
  );
}
