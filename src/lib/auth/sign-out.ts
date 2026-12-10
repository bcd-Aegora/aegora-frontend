/**
 * Sign-out must be a full-page navigation (a plain `<form method="post">`), not a server action.
 * A server action's redirect is followed by the client router as a background fetch, so the
 * browser never visits the IdP's end-session URL: local cookies clear, but the Auth0 session
 * survives and the next "Sign in" silently logs the same user back in.
 */
export const SIGN_OUT_PATH = "/auth/logout";
