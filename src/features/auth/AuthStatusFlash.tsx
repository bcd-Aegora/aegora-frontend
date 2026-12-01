"use client";

import { useEffect, useState } from "react";
import { SessionEndIcon } from "@/components/ui/icons";

type Props = {
  /** When true on first mount, show once then clear `signedOut` from the URL. */
  signedOut?: boolean;
};

/**
 * Console-style status line for auth. Not a sticky form Notice: it appears briefly,
 * then removes `?signedOut=1` so a refresh does not keep showing it.
 */
export function AuthStatusFlash({ signedOut = false }: Props) {
  const [visible, setVisible] = useState(signedOut);

  useEffect(() => {
    if (!signedOut) return;

    const url = new URL(window.location.href);
    if (url.searchParams.has("signedOut")) {
      url.searchParams.delete("signedOut");
      const next = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState(null, "", next);
    }

    const hide = window.setTimeout(() => setVisible(false), 4200);
    return () => window.clearTimeout(hide);
  }, [signedOut]);

  if (!visible) return null;

  return (
    <div className="auth-statusFlash" role="status" aria-live="polite">
      <span className="auth-statusFlashMark" aria-hidden="true">
        <SessionEndIcon />
      </span>
      <p className="auth-statusFlashText">Console session ended. Sign in when you are ready.</p>
      <button
        type="button"
        className="auth-statusFlashDismiss"
        aria-label="Dismiss"
        onClick={() => setVisible(false)}
      >
        Dismiss
      </button>
    </div>
  );
}
