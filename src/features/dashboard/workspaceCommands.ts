import type { NavIconName } from "./nav";

export type PaletteCommand = {
  id: string;
  label: string;
  hint: string;
  href: string;
  icon: NavIconName;
  keywords: string;
  attention?: boolean;
};

/** Workspace actions for the Ctrl/Cmd+K menu. Only organization (OIDC) sign-ins can create workspaces. */
export function workspaceCommands(canCreateWorkspace: boolean): PaletteCommand[] {
  if (!canCreateWorkspace) return [];
  return [
    {
      id: "create-workspace",
      label: "Create workspace",
      hint: "Workspace",
      href: "/workspaces/new",
      icon: "settings",
      keywords: "new another add workspace team organization",
    },
  ];
}
