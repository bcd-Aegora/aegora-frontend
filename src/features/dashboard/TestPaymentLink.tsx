import { ButtonLink } from "@/components/ui";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";

/**
 * Empty pages teach with a real test payment on the test network, not browser-only sample data.
 * Shown only to roles that may run one. The API still enforces the permission.
 */
export function TestPaymentLink({ role }: { role: SessionRole }) {
  if (!can(role, WorkspacePermissions.PREFLIGHT_RUN)) return null;
  return (
    <ButtonLink href="/preflight" variant="secondary">
      Send a test payment →
    </ButtonLink>
  );
}
