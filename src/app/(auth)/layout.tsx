import { AuthShell } from "@/features/auth/AuthShell";
import { resolveAuthMode } from "@/lib/auth/mode";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <AuthShell authMode={resolveAuthMode()}>{children}</AuthShell>;
}
