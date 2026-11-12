import type { AgentStatus } from "./types";

/**
 * A single-hue ring, so the page stays in the brand's indigo family. State is told by shape and
 * weight as well as tone: solid gradient = authorised, solid pale = on hold, dashed = cut off.
 */
const RING: Record<AgentStatus, string> = {
  ACTIVE: "bg-[linear-gradient(145deg,#192b78,#b3c6fb)]",
  PAUSED: "bg-brand-periwinkle",
  REVOKED: "bg-[repeating-conic-gradient(#526492_0_12deg,transparent_12deg_24deg)] opacity-60",
};

const LETTER: Record<AgentStatus, string> = {
  ACTIVE: "text-brand-indigo",
  PAUSED: "text-brand-muted",
  REVOKED: "text-brand-muted/70",
};

const SIZE = {
  md: "h-11 w-11 text-lg",
  lg: "h-14 w-14 text-2xl",
  xl: "h-16 w-16 text-3xl",
} as const;

type Props = {
  name: string;
  /** Omit for the neutral "not created yet" preview seal. */
  status?: AgentStatus;
  size?: keyof typeof SIZE;
};

/** Monogram seal. Decorative: the name and the status badge carry the meaning for assistive tech. */
export function AgentSeal({ name, status, size = "lg" }: Props) {
  const letter = name.trim().charAt(0).toUpperCase();
  return (
    <span aria-hidden="true" className={`relative inline-flex shrink-0 ${SIZE[size]}`}>
      <span
        className={`absolute inset-0 rounded-full ${status ? RING[status] : "bg-brand-periwinkle/40"}`}
      />
      <span
        className={`absolute inset-[2px] flex items-center justify-center rounded-full bg-white font-display font-semibold transition-colors duration-200 ${
          status ? LETTER[status] : "text-brand-muted"
        }`}
      >
        {letter || (status ? "A" : "+")}
      </span>
      {status === "ACTIVE" ? (
        <span className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full bg-ok ring-2 ring-white" />
      ) : null}
    </span>
  );
}
