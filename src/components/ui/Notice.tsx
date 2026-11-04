import type { ReactNode } from "react";

type Tone = "info" | "success" | "warning" | "danger";

const TONE: Record<Tone, string> = {
  info: "border-brand-indigo/15 bg-brand-ice/70 text-brand-indigo",
  success: "border-[#2f8a68]/25 bg-[#e7f4ef] text-[#1d3b30]",
  warning: "border-[#c48a12]/30 bg-[#fff6d9] text-[#644b17]",
  danger: "border-[#c2456b]/30 bg-[#ffe9ef] text-[#7a2843]",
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
      className={`rounded-lg border px-3 py-2.5 text-sm ${TONE[tone]} ${className}`.trim()}
    >
      {children}
    </div>
  );
}
