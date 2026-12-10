import { resolveForwardAuthorization } from "@/lib/auth/bff-token";
import { getConsoleSession } from "@/lib/auth/console-session";
import { resolveAuthMode } from "@/lib/auth/mode";
import { refreshOidcSessionIfNeeded } from "@/lib/auth/oidc/refresh-session";
import { OIDC_AT_COOKIE } from "@/lib/auth/oidc/tokens";
import { cookies } from "next/headers";
import { errorBody, readWorkspaceId, resolveUpstreamUrl } from "@/lib/api/upstream";

/**
 * Same-origin proxy to the Aegora API.
 * OIDC: forwards the caller's access token. Demo: `dev:<session.userId>`.
 * Never forwards a shared human AEGORA_API_TOKEN. The browser never sees the credential.
 * The proxy does not decide permissions — the backend stays authoritative.
 */
const TIMEOUT_MS = 15_000;
const production = process.env.NODE_ENV === "production";

async function forward(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const mode = resolveAuthMode();
  const store = await cookies();

  if (mode === "oidc") {
    const refreshed = await refreshOidcSessionIfNeeded(store);
    if (refreshed === "unauthenticated") {
      return Response.json(errorBody("UNAUTHENTICATED", "Sign in to use the console."), { status: 401 });
    }
  }

  const session = await getConsoleSession();
  const auth = resolveForwardAuthorization({
    mode,
    oidcAccessToken: store.get(OIDC_AT_COOKIE)?.value,
    demoUserId: session?.kind === "demo" ? session.userId : undefined,
  });

  if (auth.type === "misconfigured") {
    return Response.json(
      errorBody("AUTH_MISCONFIGURED", "Console authentication is not configured on this server."),
      { status: 503 },
    );
  }
  if (auth.type === "unauthenticated") {
    return Response.json(errorBody("UNAUTHENTICATED", "Sign in to use the console."), { status: 401 });
  }

  const base = process.env.AEGORA_API_BASE_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
  const { path } = await context.params;
  const target = resolveUpstreamUrl(base, path, new URL(request.url).search, production);
  if (!target) {
    return Response.json(errorBody("NOT_FOUND", "That API path is not available here."), { status: 404 });
  }

  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const workspace = readWorkspaceId(request.headers.get("x-workspace-id"));
  const contentType = request.headers.get("content-type");

  try {
    const upstream = await fetch(target, {
      method: request.method,
      headers: {
        authorization: `Bearer ${auth.token}`,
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
export const DELETE = forward;
