/**
 * The console once let a live workspace switch to browser-only sample data and remembered that
 * choice. Live workspaces now always show API data, so these saved choices are deleted on sight.
 * Saved sample data itself is kept: it is still used when no API is configured.
 */
export function legacyDemoModeKeys(workspaceId: string): string[] {
  return [
    `aegora:approvals:mode-v1:${workspaceId}`,
    `aegora.demoCatalog.mode.v1:${workspaceId}`,
    "aegora-f17-demo-view",
  ];
}

function browserStorage(): Pick<Storage, "removeItem"> | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function forgetLegacyDemoModes(
  workspaceId: string,
  storage: Pick<Storage, "removeItem"> | null = browserStorage(),
): void {
  if (!storage) return;
  for (const key of legacyDemoModeKeys(workspaceId)) {
    try {
      storage.removeItem(key);
    } catch {
      // Storage can be disabled. Nothing reads these keys any more, so leaving one is harmless.
    }
  }
}
