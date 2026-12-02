/**
 * Local Matrix A smoke only: auto-grant OWNER on ws_demo after SSO.
 * Default off so OIDC first-run matches production (empty → create).
 * Never enabled in production.
 */
export function isClaimDemoWorkspaceEnabled(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  if (env.NODE_ENV === "production") return false;
  return env.AEGORA_CLAIM_DEMO_WORKSPACE?.trim() === "1";
}
