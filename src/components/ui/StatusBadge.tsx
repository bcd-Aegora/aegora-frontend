export type StatusTone = "success" | "warning" | "danger" | "neutral";

const TONE: Record<StatusTone, { chip: string; dot: string }> = {
  success: { chip: "bg-ok-soft text-ok-ink", dot: "bg-ok" },
  warning: { chip: "bg-warn-soft text-warn-ink", dot: "bg-warn" },
  danger: { chip: "bg-bad-soft text-bad-ink", dot: "bg-bad" },
  neutral: { chip: "bg-brand-ice text-brand-indigo", dot: "bg-brand-muted" },
};

/**
 * Status chip. The dot + text label mean state is never conveyed by color alone.
 */
export function StatusBadge({ tone, children }: { tone: StatusTone; children: string }) {
  const style = TONE[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${style.chip}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {children}
    </span>
  );
}
