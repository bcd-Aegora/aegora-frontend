"use client";

import { useSyncExternalStore } from "react";

/**
 * A counter bumped after any create, update or delete. A page that shows workspace data depends on
 * it, so an action taken anywhere re-reads what is on screen without a document load.
 */
let revision = 0;
const listeners = new Set<() => void>();

/** Registers a listener. Exported so a test can watch the signal the hook subscribes to. */
export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Call after a successful create, update or delete. */
export function noteDataChanged() {
  revision += 1;
  listeners.forEach((listener) => listener());
}

/** The revision a page's data effect depends on. Server render uses 0, so both sides agree. */
export function useDataRevision(): number {
  return useSyncExternalStore(
    subscribe,
    () => revision,
    () => 0,
  );
}
