"use client";

import { PageHeader, PermissionDenied } from "@/components/ui";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";

export function DevelopersPage({ workspaceId, role }: { workspaceId: string; role: SessionRole }) {
  void workspaceId;
  if (!can(role, WorkspacePermissions.PREFLIGHT_RUN)) {
    return (
      <PermissionDenied title="Developers is not available to your role">
        Sending test requests needs the developer, admin or owner role.
      </PermissionDenied>
    );
  }
  return (
    <section className="space-y-8">
      <PageHeader
        title="Developers"
        description="Everything you need to connect an agent: a quickstart, a real preflight console, and every decision and reason code explained."
        next="Pick an agent, send a preflight, and read the response."
      />
    </section>
  );
}
