"use client";

import { useSyncExternalStore } from "react";

const KEY = "aegora.agents.listing";

/** Remembers the list view for this tab, so a link back to the list can return to it. */
export function rememberListing(search: string): void {
  try {
    window.sessionStorage.setItem(KEY, search);
  } catch {
    // Storage can be blocked. The link then leads to the default view.
  }
}

function readHref(): string {
  try {
    const search = window.sessionStorage.getItem(KEY) ?? "";
    return search.startsWith("?") ? `/agents${search}` : "/agents";
  } catch {
    return "/agents";
  }
}

const neverChanges = () => () => {};

/** Where "All agents" should lead: the list as this tab last showed it. */
export function useListingHref(): string {
  return useSyncExternalStore(neverChanges, readHref, () => "/agents");
}
