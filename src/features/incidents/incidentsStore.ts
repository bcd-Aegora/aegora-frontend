"use client";

import { useSyncExternalStore } from "react";
import type { ApiFailure } from "@/lib/api/describeApiError";
import { noteDataChanged } from "@/lib/state/dataRevision";
import { upsertIncidentIn } from "./incidentRules";
import type { Incident } from "./types";

export type IncidentsLoad = { status: "idle" | "loading" | "ready" | "failed"; failure: ApiFailure | null };

type Snapshot = { incidents: readonly Incident[]; load: IncidentsLoad; reloadKey: number };

/** Stable server snapshot: nothing is known until the client loads. */
const INITIAL: Snapshot = { incidents: [], load: { status: "idle", failure: null }, reloadKey: 0 };

let snapshot: Snapshot = INITIAL;
const listeners = new Set<() => void>();

function set(next: Snapshot) {
  snapshot = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setIncidentsLoading() {
  set({ ...snapshot, load: { status: "loading", failure: null } });
}

export function setIncidents(list: readonly Incident[]) {
  set({ ...snapshot, incidents: list, load: { status: "ready", failure: null } });
}

/** Demo mode: nothing to fetch; keep any incidents opened in this tab. */
export function markDemoReady() {
  set({ ...snapshot, load: { status: "ready", failure: null } });
}

/** A failed load keeps the last known list but says the state is unknown. */
export function setIncidentsFailed(failure: ApiFailure) {
  set({ ...snapshot, load: { status: "failed", failure } });
}

export function upsertIncident(incident: Incident) {
  set({ ...snapshot, incidents: upsertIncidentIn(snapshot.incidents, incident) });
  noteDataChanged();
}

export function reloadIncidents() {
  set({ ...snapshot, reloadKey: snapshot.reloadKey + 1 });
}

export function useIncidentsSnapshot(): Snapshot {
  return useSyncExternalStore(subscribe, () => snapshot, () => INITIAL);
}
