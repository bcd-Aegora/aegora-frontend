export type AgentView = "cards" | "list";

export const DEFAULT_VIEW: AgentView = "cards";
export const VIEW_KEY = "aegora.agents.view";

type Store = Pick<Storage, "getItem" | "setItem">;

/** Keeps the choice for this page session when the browser blocks storage. */
let fallback: AgentView | null = null;

export function parseView(raw: string | null): AgentView {
  return raw === "cards" || raw === "list" ? raw : DEFAULT_VIEW;
}

export function readView(storage: Store): AgentView {
  try {
    return parseView(storage.getItem(VIEW_KEY));
  } catch {
    return fallback ?? DEFAULT_VIEW;
  }
}

export function writeView(view: AgentView, storage: Store): void {
  fallback = view;
  try {
    storage.setItem(VIEW_KEY, view);
  } catch {
    // Saving the preference is optional.
  }
}
