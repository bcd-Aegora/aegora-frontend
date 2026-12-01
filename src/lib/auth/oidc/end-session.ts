/** Auth0 `/v2/logout` wants `returnTo`; standard OIDC end-session wants `post_logout_redirect_uri`. */
export function idpLogoutRedirect(endSessionUrl: string, clientId: string, postLogout: string): URL {
  const end = new URL(endSessionUrl);
  if (end.pathname.includes("/v2/logout")) {
    end.searchParams.set("returnTo", postLogout);
  } else {
    end.searchParams.set("post_logout_redirect_uri", postLogout);
  }
  if (clientId) end.searchParams.set("client_id", clientId);
  return end;
}
