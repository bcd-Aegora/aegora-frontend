export type OidcDiscovery = {
  authorization_endpoint: string;
  token_endpoint: string;
  end_session_endpoint?: string;
};

function trimTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

/** Fetch OIDC discovery. Caller must only invoke when OIDC is configured. */
export async function fetchOidcDiscovery(
  issuer: string,
  fetchImpl: typeof fetch = fetch,
): Promise<OidcDiscovery> {
  const url = `${trimTrailingSlash(issuer)}/.well-known/openid-configuration`;
  const response = await fetchImpl(url, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`OIDC discovery failed (${response.status})`);
  }
  const body = (await response.json()) as Partial<OidcDiscovery>;
  if (
    typeof body.authorization_endpoint !== "string" ||
    !body.authorization_endpoint ||
    typeof body.token_endpoint !== "string" ||
    !body.token_endpoint
  ) {
    throw new Error("OIDC discovery is missing authorize or token endpoints");
  }
  return {
    authorization_endpoint: body.authorization_endpoint,
    token_endpoint: body.token_endpoint,
    ...(typeof body.end_session_endpoint === "string" && body.end_session_endpoint
      ? { end_session_endpoint: body.end_session_endpoint }
      : {}),
  };
}

export function readOidcEnv(env: NodeJS.ProcessEnv = process.env): {
  issuer: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  scopes: string;
  audience: string | null;
  endSessionUrl: string | null;
} {
  return {
    issuer: env.OIDC_ISSUER?.trim() ?? "",
    clientId: env.OIDC_CLIENT_ID?.trim() ?? "",
    clientSecret: env.OIDC_CLIENT_SECRET?.trim() ?? "",
    redirectUri: env.OIDC_REDIRECT_URI?.trim() ?? "",
    scopes: env.OIDC_SCOPES?.trim() || "openid profile email",
    audience: env.OIDC_AUDIENCE?.trim() || null,
    endSessionUrl: env.OIDC_END_SESSION_URL?.trim() || null,
  };
}
