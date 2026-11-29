import { getSession } from "@/lib/auth/get-session";
import { errorBody, readWorkspaceId, resolveUpstreamUrl } from "@/lib/api/upstream";

/**
 * Same-origin proxy to the Aegora API. In production the credential lives only in
 * `AEGORA_API_TOKEN`. In local demo mode the token is `dev:<session.userId>` so Matrix A
 * RBAC matches the console role switcher. The browser never sees the credential.
 * The proxy does not decide permissions — the backend stays authoritative.
 */
const TIMEOUT_MS = 15_000;
const production = process.env.NODE_ENV === "production";

function resolveForwardToken(userId: string): string {
  if (production) {
    return process.env.AEGORA_API_TOKEN ?? "";
  }
  // Local Matrix A demo subjects (user_demo, user_admin, …).
  return `dev:${userId}`;
}

async function forward(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const session = await getSession();
  if (!session) {
    return Response.json(errorBody("UNAUTHENTICATED", "Sign in to use the console."), { status: 401 });
  }

  const base = process.env.AEGORA_API_BASE_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
  const token = resolveForwardToken(session.userId);
  const { path } = await context.params;
  const target = resolveUpstreamUrl(base, path, new URL(request.url).search, production);
  if (!target || !token) {
    return Response.json(errorBody("NOT_FOUND", "That API path is not available here."), { status: 404 });
  }

  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const workspace = readWorkspaceId(request.headers.get("x-workspace-id"));
  const contentType = request.headers.get("content-type");

  try {
    const upstream = await fetch(target, {
      method: request.method,
      headers: {
        authorization: `Bearer ${token}`,
        ...(workspace ? { "x-workspace-id": workspace } : {}),
        ...(hasBody && contentType ? { "content-type": contentType } : {}),
      },
      body: hasBody ? await request.text() : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    return new Response(upstream.status === 204 ? null : upstream.body, {
      status: upstream.status,
      headers: { "content-type": upstream.headers.get("content-type") ?? "application/json" },
    });
  } catch {
    return Response.json(
      errorBody("UPSTREAM_UNAVAILABLE", "The Aegora API did not answer. Nothing was changed."),
      { status: 502 },
    );
  }
}

export const GET = forward;
export const POST = forward;
export const PATCH = forward;
