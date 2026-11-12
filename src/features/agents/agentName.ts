/** Client-side naming rules. A UX guide only: the backend decides what it accepts. */
export const MIN_NAME_LENGTH = 2;
export const MAX_NAME_LENGTH = 40;

export type NameCheck =
  | { valid: true; kind: null; message: null }
  | { valid: false; kind: "empty"; message: null }
  | { valid: false; kind: "short" | "long" | "duplicate"; message: string };

/** `existing` is the names already in the loaded list; comparison ignores case and surrounding spaces. */
export function validateAgentName(name: string, existing: readonly string[]): NameCheck {
  const trimmed = name.trim();
  if (trimmed === "") return { valid: false, kind: "empty", message: null };
  if (trimmed.length < MIN_NAME_LENGTH) {
    return { valid: false, kind: "short", message: `Name the agent (at least ${MIN_NAME_LENGTH} characters).` };
  }
  if (trimmed.length > MAX_NAME_LENGTH) {
    return { valid: false, kind: "long", message: `Keep the name to ${MAX_NAME_LENGTH} characters or fewer.` };
  }
  const lower = trimmed.toLowerCase();
  if (existing.some((other) => other.trim().toLowerCase() === lower)) {
    return {
      valid: false,
      kind: "duplicate",
      message: `An agent named ${trimmed} already exists. Pick a different name.`,
    };
  }
  return { valid: true, kind: null, message: null };
}

const SUGGESTIONS = ["ResearchBot", "OpsCourier", "SupportBot", "BillingAgent", "DataSteward"] as const;

/** Starter names for an empty field, skipping any already taken. */
export function availableSuggestions(existing: readonly string[], count = 3): string[] {
  const taken = new Set(existing.map((name) => name.trim().toLowerCase()));
  return SUGGESTIONS.filter((name) => !taken.has(name.toLowerCase())).slice(0, Math.max(0, count));
}
