const CODE_PREFIX = /^([A-Z][A-Z0-9_]+):\s+(\S.*)$/;

/**
 * Policy reasons arrive as "CODE: sentence". People read the sentence; auditors still need the code,
 * so it is returned separately and shown as secondary text. The data itself is never rewritten.
 */
export function splitReason(reason: string): { code: string | null; text: string } {
  const match = CODE_PREFIX.exec(reason);
  if (!match) return { code: reason.match(/^[A-Z][A-Z0-9_]+$/) ? reason : null, text: reason };
  const [, code, sentence] = match;
  return { code, text: sentence.charAt(0).toUpperCase() + sentence.slice(1) };
}

/** A fixed UTC time, so a record reads the same for every reviewer. Unparseable input is returned as is. */
export function formatCaptured(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
  const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC" }).format(date);
  return `${day}, ${time} UTC`;
}
