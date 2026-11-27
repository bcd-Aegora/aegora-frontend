"use client";

import { useEffect, useState } from "react";

// A view preference only. Live transactions/audit data always stays on the server.
const STORAGE_KEY = "aegora-f17-demo-view";

export function useF17DemoView(configured: boolean) {
  const [demo, setDemo] = useState(!configured);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      if (configured) {
        try {
          setDemo(window.localStorage.getItem(STORAGE_KEY) === "demo");
        } catch {
          // Browser storage can be disabled. The page still works without persistence.
        }
      }
      setReady(true);
    });
    return () => { cancelled = true; };
  }, [configured]);

  const chooseDemo = (nextDemo: boolean) => {
    setDemo(nextDemo);
    if (!configured) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, nextDemo ? "demo" : "live");
    } catch {
      // Preference saving is optional.
    }
  };

  return { demo: demo || !configured, ready, chooseDemo };
}
