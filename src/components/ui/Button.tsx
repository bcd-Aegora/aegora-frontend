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

/* Solid buttons carry a lit top edge and a tinted drop shadow, so they read as pressable. */
const SOLID = "min-h-11 rounded-xl border border-transparent px-4 py-2.5 text-sm font-semibold text-white";

const VARIANT: Record<Variant, string> = {
  primary: `${SOLID} bg-[linear-gradient(180deg,#2e43b4_0%,var(--brand-indigo)_100%)] shadow-[inset_0_1px_0_#ffffff33,0_1px_2px_#192b7840,0_8px_16px_-8px_#192b7866] hover:brightness-110`,
  approve: `${SOLID} bg-[linear-gradient(180deg,#1f9fc2_0%,var(--approve)_100%)] shadow-[inset_0_1px_0_#ffffff40,0_1px_2px_#0b465940,0_8px_16px_-8px_#157a9680] hover:brightness-110`,
  secondary:
    "glass min-h-11 rounded-xl px-4 py-2.5 text-sm font-semibold text-brand-indigo hover:brightness-[1.02]",
  ghost:
    "min-h-11 rounded-xl border-0 bg-transparent px-3 py-2 text-sm font-medium text-brand-indigo hover:bg-white/70 md:min-h-9",
  danger:
    "glass min-h-11 rounded-xl !border-transparent px-3 py-2 text-sm font-semibold text-bad-ink hover:brightness-[1.02] md:min-h-9",
  dangerSolid: `${SOLID} bg-[linear-gradient(180deg,var(--danger-solid)_0%,var(--bad-ink)_100%)] shadow-[inset_0_1px_0_#ffffff33,0_1px_2px_#8c1f2b50,0_8px_16px_-8px_#8c1f2b73] hover:brightness-110`,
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
}: {
  href: string;
  variant?: Variant;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={`${BASE} ui-button--${variant} ${VARIANT[variant]} ${className}`.trim()}>
      {children}
    </Link>
  );
}
