/** Small stroke icons for the setup flow. One 16px grid and 1.8 stroke, matching NavIcon. */

function Icon({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`.trim()}
    >
      {children}
    </svg>
  );
}

export function SignOutIcon() {
  return (
    <Icon>
      <path d="M6.25 3.25H3.75a1 1 0 0 0-1 1v7.5a1 1 0 0 0 1 1h2.5" />
      <path d="M10.25 10.75 13.25 8l-3-2.75" />
      <path d="M13 8H6.25" />
    </Icon>
  );
}

export function CopyIcon() {
  return (
    <Icon>
      <rect x="5.5" y="5.5" width="7.5" height="7.5" rx="1.5" />
      <path d="M10.5 5.5V4a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5" />
    </Icon>
  );
}

export function CheckIcon() {
  return (
    <Icon>
      <path d="m3.5 8.5 3 3 6-7" />
    </Icon>
  );
}

export function ArrowRightIcon() {
  return (
    <Icon className="transition-transform duration-200 ease-out group-hover:translate-x-0.5 motion-reduce:transition-none">
      <path d="M3 8h10" />
      <path d="m9 4 4 4-4 4" />
    </Icon>
  );
}

export function SpinnerIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
      className="shrink-0 animate-spin motion-reduce:animate-none"
    >
      <circle cx="8" cy="8" r="5.5" strokeOpacity="0.25" />
      <path d="M13.5 8a5.5 5.5 0 0 0-5.5-5.5" />
    </svg>
  );
}
