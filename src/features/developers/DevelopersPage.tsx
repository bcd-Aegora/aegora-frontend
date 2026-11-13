"use client";

import { PageHeader, PermissionDenied, SectionHeading } from "@/components/ui";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import { LockedSection } from "./LockedSection";
import { ReasonCodesSection } from "./ReasonCodesSection";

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
      <ReasonCodesSection />
      <section aria-label="API keys and webhooks" className="space-y-4">
        <SectionHeading title="API keys and webhooks" hint="Coming with backend support." />
        <div className="grid gap-3 sm:grid-cols-2">
          <LockedSection title="API keys">
            The backend does not issue API keys yet. Until it does, requests use your signed-in workspace session and the workspace id header shown in the quickstart. Nothing here creates or stores a key.
          </LockedSection>
          <LockedSection title="Webhooks">
            The backend does not send webhooks yet. For now, check Approvals and Payments in the console, or poll the audit timeline for a payment.
          </LockedSection>
        </div>
      </section>
    </section>
  );
}
