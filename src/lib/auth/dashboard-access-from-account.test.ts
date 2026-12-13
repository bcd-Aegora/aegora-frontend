import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ApiAccountStatus } from "@/lib/api/types";
import { dashboardAccessFromAccount } from "./dashboard-access-from-account";

const context = { userId: "auth0|1", sessionEmail: "session@x.com" };

function me(overrides: Partial<ApiAccountStatus> = {}): ApiAccountStatus {
  return {
    subject: "auth0|1",
    email: "ada@x.com",
    emailVerified: true,
    workspaces: [],
    wallet: null,
    ...overrides,
  };
}

describe("dashboardAccessFromAccount", () => {
  it("sends an unverified person to verify, even with a workspace", () => {
    const access = dashboardAccessFromAccount(
      me({ emailVerified: false, workspaces: [{ id: "ws-1", name: "Acme", role: "OWNER" }] }),
      context,
    );
    assert.deepEqual(access, { state: "unverified", userId: "auth0|1", email: "ada@x.com" });
  });

  it("falls back to the session email when the IdP shares none", () => {
    const access = dashboardAccessFromAccount(me({ email: null, emailVerified: false }), context);
    assert.equal(access.state === "unverified" && access.email, "session@x.com");
  });

  it("offers create-workspace only to a verified person with no workspace", () => {
    assert.deepEqual(dashboardAccessFromAccount(me(), context), {
      state: "empty",
      userId: "auth0|1",
      email: "ada@x.com",
      emailClaim: true,
    });
  });

  it("opens the invited workspace once verified", () => {
    const access = dashboardAccessFromAccount(
      me({ workspaces: [{ id: "ws-1", name: "Acme", role: "REVIEWER" }] }),
      context,
    );
    assert.equal(access.state, "ready");
    if (access.state !== "ready") return;
    assert.equal(access.session.workspaceId, "ws-1");
    assert.equal(access.session.role, "reviewer");
  });

  it("prefers the remembered workspace, else the first", () => {
    const workspaces = [
      { id: "ws-1", name: "One", role: "OWNER" as const },
      { id: "ws-2", name: "Two", role: "ADMIN" as const },
    ];
    const preferred = dashboardAccessFromAccount(me({ workspaces }), { ...context, preferredWorkspaceId: "ws-2" });
    const stale = dashboardAccessFromAccount(me({ workspaces }), { ...context, preferredWorkspaceId: "gone" });
    assert.equal(preferred.state === "ready" && preferred.session.workspaceId, "ws-2");
    assert.equal(stale.state === "ready" && stale.session.workspaceId, "ws-1");
  });
});
