import { readOidcEnv } from "./discovery";

export type TokenResponse = {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  id_token?: string;
  token_type?: string;
};

function parseJwtPayload(jwt: string): Record<string, unknown> | null {
  const parts = jwt.split(".");
  if (parts.length < 2 || !parts[1]) return null;
  try {
    const json = atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/**
 * True when the access token carries a non-empty `email` claim. The API binds pending
 * email invites from this claim only, so a missing claim means an invite cannot match.
 */
export function accessTokenHasEmailClaim(accessToken: string): boolean {
  const claims = parseJwtPayload(accessToken);
  return typeof claims?.email === "string" && claims.email.trim().length > 0;
}

/** Best-effort claims for UI meta — not used for API authorization. */
export function metaFromTokenResponse(tokens: TokenResponse): {
  sub: string;
  email?: string;
  exp?: number;
} | null {
  const idClaims = tokens.id_token ? parseJwtPayload(tokens.id_token) : null;
  const atClaims = parseJwtPayload(tokens.access_token);
  const sub =
    (typeof idClaims?.sub === "string" && idClaims.sub) ||
    (typeof atClaims?.sub === "string" && atClaims.sub) ||
    "";
  if (!sub) return null;
  const email =
    (typeof idClaims?.email === "string" && idClaims.email) ||
    (typeof atClaims?.email === "string" && atClaims.email) ||
    undefined;
  let exp: number | undefined;
  if (typeof atClaims?.exp === "number") exp = atClaims.exp;
  else if (typeof tokens.expires_in === "number") {
    exp = Math.floor(Date.now() / 1000) + tokens.expires_in;
  }
  return { sub, ...(email ? { email } : {}), ...(exp !== undefined ? { exp } : {}) };
}

export async function exchangeAuthorizationCode(args: {
  tokenEndpoint: string;
  code: string;
  codeVerifier: string;
  env?: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
}): Promise<TokenResponse> {
  const oidc = readOidcEnv(args.env);
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code: args.code,
    redirect_uri: oidc.redirectUri,
    client_id: oidc.clientId,
    client_secret: oidc.clientSecret,
    code_verifier: args.codeVerifier,
  });
  const response = await (args.fetchImpl ?? fetch)(args.tokenEndpoint, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body,
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`OIDC token exchange failed (${response.status})`);
  }
  const json = (await response.json()) as Partial<TokenResponse>;
  if (typeof json.access_token !== "string" || !json.access_token) {
    throw new Error("OIDC token response missing access_token");
  }
  return {
    access_token: json.access_token,
    ...(typeof json.refresh_token === "string" ? { refresh_token: json.refresh_token } : {}),
    ...(typeof json.expires_in === "number" ? { expires_in: json.expires_in } : {}),
    ...(typeof json.id_token === "string" ? { id_token: json.id_token } : {}),
    ...(typeof json.token_type === "string" ? { token_type: json.token_type } : {}),
  };
}

export async function refreshAccessToken(args: {
  tokenEndpoint: string;
  refreshToken: string;
  env?: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
}): Promise<TokenResponse> {
  const oidc = readOidcEnv(args.env);
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: args.refreshToken,
    client_id: oidc.clientId,
    client_secret: oidc.clientSecret,
  });
  const response = await (args.fetchImpl ?? fetch)(args.tokenEndpoint, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body,
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`OIDC refresh failed (${response.status})`);
  }
  const json = (await response.json()) as Partial<TokenResponse>;
  if (typeof json.access_token !== "string" || !json.access_token) {
    throw new Error("OIDC refresh response missing access_token");
  }
  return {
    access_token: json.access_token,
    refresh_token:
      typeof json.refresh_token === "string" ? json.refresh_token : args.refreshToken,
    ...(typeof json.expires_in === "number" ? { expires_in: json.expires_in } : {}),
    ...(typeof json.id_token === "string" ? { id_token: json.id_token } : {}),
  };
}
