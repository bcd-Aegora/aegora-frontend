import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "dangerSolid" | "link";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  children: ReactNode;
};

const BASE =
  "inline-flex items-center justify-center gap-2 transition disabled:cursor-not-allowed disabled:opacity-50";

const VARIANT: Record<Variant, string> = {
  primary:
    "min-h-11 rounded-lg bg-brand-indigo px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-indigo-hover",
  secondary:
    "min-h-11 rounded-lg border border-brand-indigo/20 bg-white px-4 py-2.5 text-sm font-semibold text-brand-indigo hover:bg-brand-ice",
  ghost:
    "min-h-11 rounded-lg border-0 bg-transparent px-3 py-2 text-sm font-medium text-brand-indigo hover:bg-brand-ice md:min-h-9",
  danger:
    "min-h-11 rounded-lg border border-[#7a2843]/25 bg-white px-3 py-2 text-sm font-semibold text-[#7a2843] hover:bg-[#ffd8e2]/60 md:min-h-9",
  dangerSolid:
    "min-h-11 rounded-lg bg-[#7a2843] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#62203a]",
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
    <button type={type} className={`${BASE} ${VARIANT[variant]} ${className}`.trim()} {...props}>
      {children}
    </button>
  );
}
