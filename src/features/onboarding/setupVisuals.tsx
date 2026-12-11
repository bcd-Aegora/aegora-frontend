import type { LucideIcon } from "lucide-react";
import { Building2, Check, Rocket, Users } from "lucide-react";

type Tone = "brand" | "lilac" | "ok" | "muted";

const TILE_TONE: Record<Tone, string> = {
  brand: "bg-[linear-gradient(140deg,var(--surface-hover),var(--brand-lilac-soft))] text-brand-indigo ring-brand-indigo/10",
  lilac: "bg-brand-lilac-soft text-brand-indigo ring-brand-lilac/40",
  ok: "bg-ok-soft text-ok-ink ring-ok/20",
  muted: "bg-ink/[0.04] text-brand-muted ring-ink/[0.06]",
};

const TILE_SIZE = {
  sm: { box: "h-8 w-8 rounded-[10px]", icon: 16 },
  md: { box: "h-10 w-10 rounded-xl", icon: 19 },
  lg: { box: "h-14 w-14 rounded-2xl", icon: 26 },
} as const;

/** A tinted rounded square holding one icon. Decorative: the text next to it carries the meaning. */
export function IconTile({
  icon: Icon,
  tone = "brand",
  size = "md",
  className = "",
}: {
  icon: LucideIcon;
  tone?: Tone;
  size?: keyof typeof TILE_SIZE;
  className?: string;
}) {
  const s = TILE_SIZE[size];
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center ring-1 ring-inset ${s.box} ${TILE_TONE[tone]} ${className}`.trim()}
    >
      <Icon size={s.icon} strokeWidth={1.9} />
    </span>
  );
}

/**
 * Hero mark for a setup screen: a large icon tile with a soft halo and a small accent dot,
 * so each step is recognisable at a glance.
 */
export function SetupHeroMark({ icon }: { icon: LucideIcon }) {
  return (
    <span aria-hidden="true" className="relative mb-4 inline-grid">
      <span className="absolute -inset-3 rounded-[1.4rem] bg-brand-lilac/25 blur-xl" />
      <IconTile icon={icon} size="lg" className="relative shadow-[0_10px_24px_-12px_var(--brand-indigo)]" />
      <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-brand-cyan ring-2 ring-[var(--brand-pearl)]" />
    </span>
  );
}

const JOURNEY: readonly { label: string; icon: LucideIcon }[] = [
  { label: "Workspace", icon: Building2 },
  { label: "Team", icon: Users },
  { label: "First payment", icon: Rocket },
];

/**
 * Where the person is in getting started: name the workspace, invite the team, then the
 * Overview checklist takes them to a first decided payment. Shown above the step heading.
 */
export function SetupJourney({ current }: { current: 1 | 2 }) {
  return (
    <ol aria-label="Getting started" className="mb-6 flex items-center gap-2 md:mb-7">
        {JOURNEY.map((stage, index) => {
          const position = index + 1;
          const state = position < current ? "done" : position === current ? "current" : "upcoming";
          const Icon = state === "done" ? Check : stage.icon;
          return (
            <li key={stage.label} className="flex min-w-0 items-center gap-2" aria-current={state === "current" ? "step" : undefined}>
              {index > 0 ? (
                <span
                  aria-hidden="true"
                  className={`h-px w-4 shrink-0 sm:w-8 ${position <= current ? "bg-brand-indigo/40" : "bg-ink/15"}`}
                />
              ) : null}
              <span
                className={`inline-flex min-w-0 items-center gap-1.5 rounded-full py-1 pr-3 pl-1 text-xs font-semibold transition-colors duration-200 ${
                  state === "current"
                    ? "bg-surface text-brand-indigo shadow-[0_1px_2px_color-mix(in_srgb,var(--brand-indigo)_8%,transparent)] ring-1 ring-brand-indigo/15"
                    : state === "done"
                      ? "text-ok-ink"
                      : "text-brand-muted"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${
                    state === "current"
                      ? "bg-brand-fill text-brand-on-fill"
                      : state === "done"
                        ? "bg-ok-soft text-ok-ink"
                        : "bg-ink/[0.05] text-brand-muted"
                  }`}
                >
                  <Icon size={13} strokeWidth={2.2} />
                </span>
                <span className={`truncate ${state === "current" ? "" : "max-sm:sr-only"}`}>{stage.label}</span>
                <span className="sr-only">
                  {state === "done" ? " (done)" : state === "current" ? " (current step)" : " (next)"}
                </span>
              </span>
            </li>
          );
        })}
    </ol>
  );
}
