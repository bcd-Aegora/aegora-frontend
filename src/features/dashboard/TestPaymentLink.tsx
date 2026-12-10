import { ButtonLink } from "@/components/ui";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";

/**
 * Empty pages teach with a real test payment on the test network, not browser-only sample data.
 * The console that sends one lives in Developers, and only roles that may run it see this link.
 */
export function TestPaymentLink({ role }: { role: SessionRole }) {
  if (!can(role, WorkspacePermissions.PREFLIGHT_RUN)) return null;
  return (
    <ButtonLink href="/developers" variant="secondary">
      Open the payment console →
    </ButtonLink>
  );
}
