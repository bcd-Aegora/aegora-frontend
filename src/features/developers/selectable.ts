/** True when `id` names an ACTIVE item in the list. Paused or revoked items are never selectable. */
export function isSelectable(items: readonly { id: string; status: string }[], id: string): boolean {
  return id !== "" && items.some((item) => item.id === id && item.status === "ACTIVE");
}

/** A stale or inactive selection counts as no selection, so it is never shown or sent. */
export function effectiveId(items: readonly { id: string; status: string }[], id: string): string {
  return isSelectable(items, id) ? id : "";
}
