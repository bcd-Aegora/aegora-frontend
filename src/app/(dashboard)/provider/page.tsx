import { ProviderPage } from "@/features/providers/ProviderPage";
import { getSession } from "@/lib/auth/get-session";

export default async function Page() {
  const session = await getSession();
  return <ProviderPage workspaceId={session?.workspaceId ?? "ws_demo"} />;
}
