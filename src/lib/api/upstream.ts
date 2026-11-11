/**
 * Server-side helpers for the /api/aegora proxy. The browser never holds the API token:
 * it calls this app, and the route handler adds the credential before forwarding.
 */

export const PROXY_BASE_PATH = "/api/aegora";

const WORKSPACE_ID = /^[A-Za-z0-9_-]{1,64}$/;

/**
 * Maps the catch-all segments to a backend URL, or null when the path must not be forwarded.
 * Only `/v1/...` is allowed, with no dot segments, so the proxy cannot be steered at other backend routes.
 * The dev bootstrap endpoint is closed in production.
 */
export function resolveUpstreamUrl(
  base: string,
  segments: string[],
  search: string,
  production: boolean,
): string | null {
  if (!base || segments.length === 0 || segments[0] !== "v1") return null;
  if (segments.some((part) => part === "" || part === "." || part === ".." || /[\\/%]/.test(part))) {
    return null;
  }
  if (production && segments[1] === "dev") return null;
  return `${base.replace(/\/$/, "")}/${segments.join("/")}${search}`;
}

/** The workspace id is chosen by the page, so treat it as untrusted input and check its shape. */
export function readWorkspaceId(value: string | null): string | null {
  return value && WORKSPACE_ID.test(value) ? value : null;
}

/** Error body in the same envelope the API uses, so the client's error handling stays one path. */
export function errorBody(code: string, message: string) {
  return { error: { code, message, correlationId: `web_${crypto.randomUUID()}` } };
}
