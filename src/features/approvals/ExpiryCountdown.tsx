"use client";

import { formatUtc } from "@/lib/format";
import { timeLeft, type TimeLeftTone } from "./timeLeft";
import { useNow } from "./useNow";

const TONE_CLASS: Record<TimeLeftTone, string> = {
  ok: "",
  soon: "font-semibold text-warn-ink",
  expired: "font-semibold text-bad-ink",
};

/**
 * Before mount (and on the server) this is today's static "Expires <time>". After mount it becomes
 * a countdown, so the server and first client render match. Display only: the backend owns expiry.
 */
export function ExpiryCountdown({ expiresAt, withTime = false }: { expiresAt: string; withTime?: boolean }) {
  const now = useNow();
  const left = now === null ? null : timeLeft(expiresAt, now);
  if (!left) return <>{withTime ? formatUtc(expiresAt) : `Expires ${formatUtc(expiresAt)}`}</>;
  return (
    <time dateTime={expiresAt} title={`Expires ${formatUtc(expiresAt)}`} className={TONE_CLASS[left.tone]}>
      {left.label}
      {withTime ? <span className="font-normal text-brand-muted"> · {formatUtc(expiresAt)}</span> : null}
    </time>
  );
}
