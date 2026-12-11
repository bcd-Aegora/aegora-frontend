import type { ReactNode } from "react";

/*
 * The spot-illustration frame shared by every console page. One drawing vocabulary: a 120×88 frame,
 * 2px ink line, flat brand tints, one soft ground shadow. Decorative only: the words beside a spot
 * carry the meaning. Every colour is a token, so the drawings follow the dark theme.
 * No AERI here; the mascot's artwork is fixed (DESIGN.md).
 */

export const INK = "var(--brand-indigo)";
export const SURFACE = "var(--surface)";
export const ICE = "var(--brand-ice)";
export const LILAC = "var(--brand-lilac)";
export const CYAN = "var(--brand-cyan)";
export const PERIWINKLE = "var(--brand-periwinkle)";
export const OK = "var(--ok)";
export const WARN = "var(--warn)";
export const BAD = "var(--bad)";

export type SpotProps = { className?: string };

export function Spot({ className = "", children }: SpotProps & { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 120 88"
      className={`shrink-0 ${className}`.trim()}
      fill="none"
      stroke={INK}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <ellipse cx="60" cy="78" rx="44" ry="5" fill={PERIWINKLE} stroke="none" opacity="0.28" />
      {children}
    </svg>
  );
}

/** Nothing matched the search or filters: a list with a magnifier. */
export function NoMatchArt({ className }: SpotProps) {
  return (
    <Spot className={className}>
      <rect x="20" y="16" width="66" height="14" rx="7" fill={SURFACE} />
      <rect x="20" y="37" width="66" height="14" rx="7" fill={SURFACE} stroke={PERIWINKLE} strokeDasharray="3 5" />
      <rect x="20" y="58" width="66" height="14" rx="7" fill={SURFACE} stroke={PERIWINKLE} strokeDasharray="3 5" />
      <path d="M30 23h24" />
      <circle cx="80" cy="46" r="17" fill={ICE} />
      <path d="M92 59l13 13" strokeWidth="4" />
      <path d="M73 41c2-4 6-6 10-5" stroke={SURFACE} />
    </Spot>
  );
}
