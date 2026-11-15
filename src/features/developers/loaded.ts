import type { ApiFailure } from "@/lib/api/describeApiError";

/** A list the page loads once: still loading, ready (possibly empty), or failed (unknown, never "empty"). */
export type Loaded<T> =
  | { status: "loading" }
  | { status: "ready"; items: T[] }
  | { status: "failed"; failure: ApiFailure };
