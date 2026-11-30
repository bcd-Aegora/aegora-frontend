import type { ReactNode } from "react";
import type { Tint } from "@/components/ui/monogramTint";
import { emblemFor, type Shape } from "./emblem";

export type EmblemVariant = "full" | "outline" | "faded" | "greyed";

const DIM: Record<EmblemVariant, string> = {
  full: "",
  outline: "",
  faded: "opacity-55",
  greyed: "opacity-50 grayscale",
};

const FILL: Record<Tint, string> = {
  lilac: "var(--brand-lilac)",
  cyan: "var(--brand-cyan)",
  periwinkle: "var(--brand-periwinkle)",
  ice: "var(--brand-ice)",
};

/** `body` takes the tint and the dark line; `detail` is the light line inside it. */
const ART: Record<Shape, { body: ReactNode; detail: ReactNode }> = {
  hex: {
    body: <path d="M50 10 84 30v40L50 90 16 70V30z" />,
    detail: <path d="M50 10v40l34 20M50 50 16 70" />,
  },
  gem: {
    body: <path d="M50 8 90 50 50 92 10 50z" />,
    detail: <path d="M50 8v84M10 50h80" />,
  },
  orb: {
    body: (
      <>
        <circle cx="50" cy="50" r="30" />
        <path d="M50 4v16M50 80v16M4 50h16M80 50h16" />
      </>
    ),
    detail: <circle cx="50" cy="50" r="13" />,
  },
  triangle: {
    body: <path d="M50 10 90 82H10z" />,
    detail: <circle cx="50" cy="58" r="13" />,
  },
  rings: {
    body: <circle cx="50" cy="50" r="40" />,
    detail: (
      <>
        <circle cx="50" cy="50" r="25" />
        <circle cx="50" cy="50" r="9" />
      </>
    ),
  },
  star: {
    body: <path d="M50 8 62 38 92 50 62 62 50 92 38 62 8 50 38 38z" />,
    detail: <circle cx="50" cy="50" r="10" />,
  },
};

/** The geometric mark that tells agents apart. Decorative: the name is always written beside it. */
export function AgentEmblem({
  id,
  variant = "full",
  className = "size-10",
}: {
  id: string;
  variant?: EmblemVariant;
  className?: string;
}) {
  const { shape, tint } = emblemFor(id);
  const outline = variant === "outline";
  const dash = outline ? "8 8" : undefined;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      className={`shrink-0 ${DIM[variant]} ${className}`}
      strokeWidth={4}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g
        fill={outline ? "none" : FILL[tint]}
        stroke={outline ? "var(--warn-ink)" : "var(--brand-indigo)"}
        strokeDasharray={dash}
      >
        {ART[shape].body}
      </g>
      <g fill="none" stroke={outline ? "var(--warn-ink)" : "#fff"} strokeDasharray={dash}>
        {ART[shape].detail}
      </g>
    </svg>
  );
}
