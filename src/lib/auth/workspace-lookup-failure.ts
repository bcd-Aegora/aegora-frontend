import { ApiClientError } from "@/lib/api/client";

/**
 * What a failed `GET /v1/workspaces` means for the console. A failure is never "no workspace":
 * only a successful, empty list may send someone to create one. A rejected token means
 * signing in again; anything else (rate limit, outage, network) is a temporary failure.
 */
export function classifyWorkspaceLookupFailure(error: unknown): "signed_out" | "unavailable" {
  if (error instanceof ApiClientError && error.status === 401) return "signed_out";
  return "unavailable";
}
