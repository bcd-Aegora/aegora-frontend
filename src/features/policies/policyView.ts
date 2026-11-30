export type PolicyView = "cards" | "list";

export const DEFAULT_VIEW: PolicyView = "cards";
export const VIEW_KEY = "aegora.policies.view";

type Store = Pick<Storage, "getItem" | "setItem">;

let fallback: PolicyView | null = null;

export function parseView(raw: string | null): PolicyView {
  return raw === "cards" || raw === "list" ? raw : DEFAULT_VIEW;
}

export function readView(storage: Store): PolicyView {
  try {
    return parseView(storage.getItem(VIEW_KEY));
  } catch {
    return fallback ?? DEFAULT_VIEW;
  }
}

export function writeView(view: PolicyView, storage: Store): void {
  fallback = view;
  try {
    storage.setItem(VIEW_KEY, view);
  } catch {
    // optional
  }
}