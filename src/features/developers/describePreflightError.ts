import { ApiClientError } from "@/lib/api/client";

/**
 * Plain-language copy for a failed simulator step. UX only: the backend decides permissions.
 * Every message says whether money moved, because that is the first thing a reader wonders.
 */
export function describePreflightError(error: unknown, fallback = "Check your inputs."): string {
  if (error instanceof ApiClientError) {
    const ref = error.correlationId ? ` Reference ${error.correlationId}.` : "";
    if (error.status === 401) return `Your session has expired. Sign in again to continue.${ref}`;
    if (error.status === 403) {
      return `Your role is not allowed to do this in the workspace. Ask a workspace owner. Nothing was saved and no money moved.${ref}`;
    }
    if (error.status === 404 || error.status === 409 || error.status === 410) {
      return `${error.message} (${error.code}). The record changed or no longer exists, so nothing was applied.${ref}`;
    }
    if (error.status === 400 || error.status === 422) {
      return `The API rejected these values: ${error.message} (${error.code}).${ref}`;
    }
    return `The Aegora API failed: ${error.message} (${error.code}). No money moved. Try again.${ref}`;
  }
  if (error instanceof Error && error.name === "TimeoutError") {
    return "The Aegora API did not respond in time. Check whether your last step was saved before you repeat it.";
  }
  if (error instanceof TypeError) {
    return "Could not reach the Aegora API. Nothing was saved and no money moved. Check your connection and try again.";
  }
  return error instanceof Error ? error.message : fallback;
}
