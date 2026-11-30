"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { DEFAULT_NEXT, safeNextPath } from "@/lib/auth/session";
import { authHref } from "./destination";
import type { AuthMode } from "./useAuthFlight";

const TABS = [
  { mode: "login", href: "/login", label: "Sign in" },
  { mode: "signup", href: "/signup", label: "Create workspace" },
] as const;

type AuthSwitchProps = {
  /** The page on screen. */
  mode: AuthMode;
  /** The page being switched to: the pill moves there at once. */
  target: AuthMode;
  onNavigate: (event: { preventDefault: () => void }, to: AuthMode, href: string) => void;
};

function Tabs({ mode, target, onNavigate, next }: AuthSwitchProps & { next: string }) {
  return (
    <nav className="auth-switch" aria-label="Sign in or create a workspace">
      {TABS.map((tab) => {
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
