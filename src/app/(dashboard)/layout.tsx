import { redirect } from "next/navigation";
import { DashboardShell } from "@/features/dashboard/DashboardShell";
import { getSession } from "@/lib/auth/get-session";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/login?next=/overview");
  return <DashboardShell session={session}>{children}</DashboardShell>;
}
