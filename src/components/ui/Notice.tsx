import type { ReactNode } from "react";

type Tone = "info" | "success" | "warning" | "danger";

const TONE: Record<Tone, string> = {
  info: "border-brand-indigo/15 bg-brand-ice/70 text-brand-indigo",
  success: "border-ok/25 bg-ok-soft text-ok-ink",
  warning: "border-warn/30 bg-warn-soft text-warn-ink",
  danger: "border-bad/30 bg-bad-soft text-bad-ink",
};

/**
 * Inline message. Errors use role="alert" (announced immediately);
 * everything else uses role="status" (announced politely).
 */
export function Notice({
  tone = "info",
  children,
  className = "",
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={`glass rounded-xl px-3.5 py-3 text-sm leading-relaxed ${TONE[tone]} ${className}`.trim()}
    >
      {children}
    </div>
  );
}
