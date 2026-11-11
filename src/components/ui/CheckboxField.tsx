import type { InputHTMLAttributes, ReactNode } from "react";

type CheckboxFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "children"> & {
  children: ReactNode;
};

/** Checkbox with a 44px tap target and its label attached, so the whole row is clickable. */
export function CheckboxField({ children, className = "", ...props }: CheckboxFieldProps) {
  return (
    <label className={`flex min-h-11 items-center gap-3 text-sm ${className}`.trim()}>
      <input type="checkbox" className="h-4 w-4 accent-brand-indigo" {...props} />
      {children}
    </label>
  );
}
