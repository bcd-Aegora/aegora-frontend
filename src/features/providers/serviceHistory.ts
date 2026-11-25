import type { ApiServiceHistoryEvent } from "@/lib/api/types";

export type HistoryLine = { title: string; details: string[] };

const q = (value: string) => `"${value}"`;

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asPair(value: unknown): { from: string | null; to: string | null } | null {
  const record = asRecord(value);
  if (!record || !("from" in record) || !("to" in record)) return null;
  const from = typeof record.from === "string" ? record.from : null;
  const to = typeof record.to === "string" ? record.to : null;
  return { from, to };
}

/** Turns one audit event into a title and plain-language detail lines. Never throws on odd data. */
export function describeHistoryEvent(event: ApiServiceHistoryEvent): HistoryLine {
  const changes = asRecord(event.changes);
  switch (event.action) {
    case "REGISTERED": {
      const details: string[] = [];
      if (changes && typeof changes.name === "string") details.push(`Name ${q(changes.name)}`);
      if (changes && typeof changes.category === "string") details.push(`Category ${q(changes.category)}`);
      return { title: "Registered", details };
    }
    case "UPDATED": {
      const details: string[] = [];
      const name = asPair(changes?.name);
      if (name && name.from !== null && name.to !== null) {
        details.push(`Renamed ${q(name.from)} to ${q(name.to)}`);
      }
      const category = asPair(changes?.category);
      if (category) {
        if (category.from !== null && category.to !== null) {
          details.push(`Category changed from ${q(category.from)} to ${q(category.to)}`);
        } else if (category.from !== null) {
          details.push(`Category cleared (was ${q(category.from)})`);
        } else if (category.to !== null) {
          details.push(`Category set to ${q(category.to)}`);
        }
      }
      return { title: "Edited", details };
    }
    case "PAUSED":
      return { title: "Paused", details: [] };
    case "RESUMED":
      return { title: "Resumed", details: [] };
    default:
      return { title: "Changed", details: [] };
  }
}

/** "25 Nov 2026, 14:02". Local time unless a time zone is given (tests pass "UTC"). */
export function formatHistoryTime(iso: string, timeZone?: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown time";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    ...(timeZone ? { timeZone } : {}),
  }).format(date);
}
