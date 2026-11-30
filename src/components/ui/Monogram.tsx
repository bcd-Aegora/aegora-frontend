import type { Tint } from "./monogramTint";

const TINT_FILL: Record<Tint, string> = {
  lilac: "bg-brand-lilac",
  cyan: "bg-brand-cyan",
  periwinkle: "bg-brand-periwinkle",
  ice: "bg-brand-ice",
};

/**
 * Soft initial tile that gives a provider or agent a stable, quiet identity in lists and panels.
 * Decorative: the name is always written beside it.
 */
export function Monogram({ name, size = "md", tint }: { name: string; size?: "md" | "lg"; tint?: Tint }) {
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center font-display font-bold text-brand-indigo ${
        tint
          ? TINT_FILL[tint]
          : "bg-[linear-gradient(145deg,#ffffff,var(--brand-ice))] shadow-[inset_0_1px_0_#ffffff,0_1px_2px_#192b781f,0_6px_14px_-8px_#3a4aa84d]"
      } ${
        size === "lg" ? "size-14 rounded-2xl text-2xl" : "size-10 rounded-xl text-base"
      }`}
    >
      {initial}
    </span>
  );
}
