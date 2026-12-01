/**
 * Auth-only 16px marks: slightly lighter stroke than console chrome icons.
 * Used for signup sequence and soft trust hints — never as sheet hero tiles.
 */

const guide = {
  "aria-hidden": true,
  viewBox: "0 0 16 16",
  className: "auth-guideIcon",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

export function WorkspaceIcon() {
  return (
    <svg {...guide}>
      <path d="M2.5 12.5V5.2L8 2.5l5.5 2.7v7.3H2.5Z" />
      <path d="M6 12.5V8h4v4.5" />
    </svg>
  );
}

export function KeyIcon() {
  return (
    <svg {...guide}>
      <circle cx="6" cy="6" r="2.75" />
      <path d="M8.2 7.8 13 12.5M11 10.5l1.6 1.6M10.2 12.2l1.5 1.5" />
    </svg>
  );
}

export function ConsoleIcon() {
  return (
    <svg {...guide}>
      <rect x="2" y="3" width="12" height="9" rx="1.5" />
      <path d="M5 8.5 7 6.5 5 4.5M8.5 9.5h2.5" />
    </svg>
  );
}

/** Inline lock for soft trust lines (no mark tile). */
export function TrustLockIcon() {
  return (
    <svg {...guide} className="auth-hintIcon">
      <rect x="4" y="7" width="8" height="6.5" rx="1.25" />
      <path d="M5.75 7V5.4a2.25 2.25 0 0 1 4.5 0V7" />
    </svg>
  );
}
