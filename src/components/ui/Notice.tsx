import type { ReactNode } from "react";

type Tone = "info" | "success" | "warning" | "danger" | "neutral";

const TONE: Record<Tone, string> = {
  info: "border-ink/5 bg-brand-ice/70 text-brand-indigo",
  success: "border-transparent bg-ok-soft text-ok-ink",
  warning: "border-transparent bg-warn-soft text-warn-ink",
  danger: "border-transparent bg-bad-soft text-bad-ink",
  neutral: "border-ink/5 bg-[color-mix(in_srgb,var(--surface)_60%,transparent)] text-brand-indigo",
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
