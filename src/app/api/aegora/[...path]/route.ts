import { getSession } from "@/lib/auth/get-session";
import { errorBody, readWorkspaceId, resolveUpstreamUrl } from "@/lib/api/upstream";

/**
 * Same-origin proxy to the Aegora API. The credential lives only in server env
 * (AEGORA_API_TOKEN), so it never ships to the browser. It only forwards for a signed-in
 * session, and it does not decide anything: the backend stays authoritative for access and money.
 */
const TIMEOUT_MS = 15_000;
const production = process.env.NODE_ENV === "production";

async function forward(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const session = await getSession();
  if (!session) {
    return Response.json(errorBody("UNAUTHENTICATED", "Sign in to use the console."), { status: 401 });
  }

  const base = process.env.AEGORA_API_BASE_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
  const token = process.env.AEGORA_API_TOKEN ?? (production ? "" : "dev");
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
