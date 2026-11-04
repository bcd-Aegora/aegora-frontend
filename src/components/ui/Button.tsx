import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "ghost" | "link";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  children: ReactNode;
};

const VARIANT: Record<Variant, string> = {
  primary:
    "rounded-lg bg-brand-indigo px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-indigo-hover disabled:opacity-50",
  ghost:
    "rounded-lg border-0 bg-transparent px-2 py-1.5 text-sm text-brand-indigo transition hover:bg-brand-ice disabled:opacity-50",
  link: "border-0 bg-transparent p-0 text-brand-indigo underline underline-offset-2 disabled:opacity-50",
};

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button type={type} className={`${VARIANT[variant]} ${className}`.trim()} {...props}>
      {children}
    </button>
  );
}
