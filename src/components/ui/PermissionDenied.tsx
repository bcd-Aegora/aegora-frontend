import type { ReactNode } from "react";
import { ButtonLink } from "./Button";
import { StatePanel } from "./StatePanel";

/**
 * Shared Matrix A deep-link / read-denied surface. UX only — the API remains authoritative.
 */
export function PermissionDenied({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <StatePanel
      kind="denied"
      title={title}
      actions={
        <ButtonLink href="/overview" variant="secondary">
          Back to overview
        </ButtonLink>
      }
    >
      <div className="space-y-3">
        <div>{children}</div>
        <p>
          Use the demo role switcher in the header to change subject. Server checks still decide what
          succeeds.
        </p>
      </div>
    </StatePanel>
  );
}
