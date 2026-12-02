import type { ApiWorkspaceSummary } from "@/lib/api/types";
import type { Session } from "@/lib/auth/types";
import { ConsoleShell } from "./ConsoleShell";

type Props = {
  session: Session;
  workspaces: ApiWorkspaceSummary[];
  children: React.ReactNode;
};

/** Server-friendly wrapper; interactive chrome lives in `ConsoleShell`. */
export function DashboardShell({ session, workspaces, children }: Props) {
  return (
    <ConsoleShell session={session} workspaces={workspaces}>
      {children}
    </ConsoleShell>
  );
}
