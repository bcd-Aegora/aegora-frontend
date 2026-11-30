import Link from "next/link";
import type { ComponentPropsWithRef, ReactNode } from "react";

type Variant = "primary" | "approve" | "secondary" | "ghost" | "danger" | "dangerSolid" | "link";

/** React 19: `ref` is an ordinary prop, so callers can focus a button without forwardRef. */
type ButtonProps = ComponentPropsWithRef<"button"> & {
  variant?: Variant;
  children: ReactNode;
};

const BASE =
  "ui-button inline-flex items-center justify-center gap-2 transition duration-150 ease-[var(--ease)] active:translate-y-px active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 disabled:active:translate-y-0";

/* Solid buttons are flat fills everywhere (console, auth, marketing): weight comes from colour and label, not gloss. */
const SOLID = "min-h-11 rounded-xl border border-transparent px-4 py-2.5 text-sm font-semibold text-white";

const VARIANT: Record<Variant, string> = {
  primary: `${SOLID} bg-brand-indigo hover:bg-brand-indigo-hover`,
  approve: `${SOLID} bg-[var(--approve)] hover:bg-[var(--approve-hover)]`,
  secondary:
    "min-h-11 rounded-xl border border-transparent bg-white px-4 py-2.5 text-sm font-semibold text-brand-indigo shadow-[0_1px_2px_#192b7814] hover:bg-[#eef2ff]",
  ghost:
    "min-h-11 rounded-xl border-0 bg-transparent px-3 py-2 text-sm font-medium text-brand-indigo hover:bg-white/70 md:min-h-9",
  danger:
    "glass min-h-11 rounded-xl !border-transparent px-3 py-2 text-sm font-semibold text-bad-ink hover:brightness-[1.02] md:min-h-9",
  dangerSolid: `${SOLID} bg-[var(--danger-solid)] hover:bg-bad-ink`,
  link: "border-0 bg-transparent p-0 text-sm text-brand-indigo underline underline-offset-2",
};

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button type={type} className={`${BASE} ui-button--${variant} ${VARIANT[variant]} ${className}`.trim()} {...props}>
      {children}
    </button>
  );
}

/** A link that looks like a Button. Use it for navigation so the element stays an anchor. */
export function ButtonLink({
  href,
  variant = "primary",
  className = "",
  children,
  "aria-label": ariaLabel,
}: {
  "aria-label"?: string;
  href: string;
  variant?: Variant;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} aria-label={ariaLabel} className={`${BASE} ui-button--${variant} ${VARIANT[variant]} ${className}`.trim()}>
      {children}
    </Link>
  );
}
