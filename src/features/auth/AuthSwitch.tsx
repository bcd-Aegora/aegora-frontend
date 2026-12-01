"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import type { AuthMode as ConsoleAuthMode } from "@/lib/auth/mode";
import { DEFAULT_NEXT, safeNextPath } from "@/lib/auth/session";
import { authHref } from "./destination";
import type { AuthMode } from "./useAuthFlight";

type AuthSwitchProps = {
  /** The page on screen. */
  mode: AuthMode;
  /** The page being switched to: the pill moves there at once. */
  target: AuthMode;
  onNavigate: (event: { preventDefault: () => void }, to: AuthMode, href: string) => void;
  /** Console auth mode: OIDC uses “Join workspace” instead of create-with-password. */
  authMode?: ConsoleAuthMode;
};

function Tabs({ mode, target, onNavigate, next, authMode = "demo" }: AuthSwitchProps & { next: string }) {
  // OIDC is a single Continue path — no Sign in / Create switch.
  if (authMode === "oidc" || authMode === "refuse") return null;

  const tabs = [
    { mode: "login" as const, href: "/login" as const, label: "Sign in" },
    { mode: "signup" as const, href: "/signup" as const, label: "Create workspace" },
  ];

  return (
    <nav className="auth-switch" aria-label="Sign in or create a workspace">
      {tabs.map((tab) => {
        const href = authHref(tab.href, next);
        return (
          <Link
            key={tab.href}
            href={href}
            // Both pages read the query, so only a full prefetch has the page ready under the flood.
            prefetch
            onNavigate={(event) => onNavigate(event, tab.mode, href)}
            data-active={target === tab.mode || undefined}
            aria-current={mode === tab.mode ? "page" : undefined}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Keeps where the visitor was going, so switching pages does not lose it. */
function TabsKeepingNext(props: AuthSwitchProps) {
  return <Tabs {...props} next={safeNextPath(useSearchParams().get("next"))} />;
}

export function AuthSwitch(props: AuthSwitchProps) {
  // Reading the query needs its own boundary, or the production build rejects the page.
  return (
    <Suspense fallback={<Tabs {...props} next={DEFAULT_NEXT} />}>
      <TabsKeepingNext {...props} />
    </Suspense>
  );
}
