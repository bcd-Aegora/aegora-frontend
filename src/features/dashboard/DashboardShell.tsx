import type { Session } from "@/lib/auth/types";
import { ConsoleShell } from "./ConsoleShell";

type Props = {
  session: Session;
  children: React.ReactNode;
};

/** Server-friendly wrapper; interactive chrome lives in `ConsoleShell`. */
export function DashboardShell({ session, children }: Props) {
  return <ConsoleShell session={session}>{children}</ConsoleShell>;
}
