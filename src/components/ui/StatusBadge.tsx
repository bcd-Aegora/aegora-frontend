export type StatusTone = "success" | "warning" | "danger" | "neutral";

const TONE: Record<StatusTone, { chip: string; dot: string }> = {
  success: { chip: "bg-[#e7f4ef] text-[#1d3b30]", dot: "bg-[#2f8a68]" },
  warning: { chip: "bg-[#fff0c4] text-[#644b17]", dot: "bg-[#c48a12]" },
  danger: { chip: "bg-[#ffd8e2] text-[#7a2843]", dot: "bg-[#c2456b]" },
  neutral: { chip: "bg-brand-ice text-brand-indigo", dot: "bg-brand-muted" },
};

/**
 * Status chip. The dot + text label mean state is never conveyed by color alone.
 */
export function StatusBadge({ tone, children }: { tone: StatusTone; children: string }) {
  const style = TONE[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${style.chip}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {children}
    </span>
  );
}
