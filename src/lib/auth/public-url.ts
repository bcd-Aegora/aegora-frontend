/**
 * Builds an absolute console URL on the public origin.
 *
 * A proxy can make `request.url` carry an internal host such as `0.0.0.0:3000`, so this reads
 * APP_BASE_URL, then the forwarded host, then the request origin.
 */
export function publicUrl(path: string, request: Request): URL {
  const pinned = process.env.APP_BASE_URL?.trim();
  if (pinned) {
    return new URL(path, pinned);
  }

  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  if (forwardedHost) {
    const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
    return new URL(path, `${forwardedProto}://${forwardedHost}`);
  }

  return new URL(path, request.url);
}
