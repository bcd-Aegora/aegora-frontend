import { ApiClientError } from "@/lib/api/client";

/** Statuses where the API definitely refused the request, so nothing was created and a new key is safe. */
const DEFINITE_REJECTION = new Set([400, 401, 403, 404, 409, 410, 422]);

/**
 * Whether the idempotency key may change after a send. `null` means the API answered successfully.
 * After a timeout, network error or 5xx the request may have reached the backend, so the key is kept:
 * sending again with the same key cannot create a duplicate payment request.
 */
export function shouldRotateKey(error: unknown): boolean {
  if (error === null) return true;
  return error instanceof ApiClientError && DEFINITE_REJECTION.has(error.status);
}
