"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/Button";

const OPEN_EVENT = "aegora-open-tour";

type Target = "nav" | "workspace" | "main";

const STEPS: { title: string; body: string; target: Target }[] = [
  {
    title: "This is your console",
    body: "Everything about payments happens here. Each request is decided against the rules you set, and nothing settles without that decision.",
    target: "main",
  },
  {
    title: "Use the sidebar",
    body: "Agents is the software that asks to pay. Budgets holds the spending rules. Payments lists every request and its decision.",
    target: "nav",
  },
  {
    title: "Your workspace",
    body: "The name here is the workspace you are in. Use the menu to switch or create another; you own the ones you create. Invite teammates from Settings → Members. They join when they sign in with the exact email you invited.",
    target: "workspace",
  },
  {
    title: "Start on Overview",
    body: "Overview tracks three steps: create an agent, set a spending rule, send a test request. It disappears once they are done.",
    target: "main",
  },
];

function storageKey(workspaceId: string) {
  return `aegora.console.tour.v1:${workspaceId}`;
}

function visibleTarget(name: Target): HTMLElement | null {
  const nodes = document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`);
  for (const node of nodes) {
    const box = node.getBoundingClientRect();
    if (box.width > 0 && box.height > 0) return node;
  }
  return null;
}

export function openConsoleTour() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

/**
 * First-visit coach marks inside the console. Dismissal is stored per workspace
 * in this browser. Replay comes from the Overview checklist.
 */
// True until this workspace's guide has been completed. Read as an external store (localStorage), so the
// first-visit check does not need a setState inside an effect.
function tourIsPending(workspaceId: string) {
  try {
    return window.localStorage.getItem(storageKey(workspaceId)) !== "done";
  } catch {
    return true;
  }
}

function subscribeTourStorage(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

export function ConsoleTour({ workspaceId }: { workspaceId: string }) {
  const router = useRouter();
  // First visit opens the guide. An explicit open or close (event or finish) overrides that default.
  const autoOpen = useSyncExternalStore(
    subscribeTourStorage,
    () => tourIsPending(workspaceId),
    () => false,
  );
  const [override, setOverride] = useState<{ workspaceId: string; open: boolean } | null>(null);
  const open = override?.workspaceId === workspaceId ? override.open : autoOpen;
  const [step, setStep] = useState(0);
  const [box, setBox] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const finish = useCallback(
    (remember: boolean) => {
      if (remember) {
        try {
          window.localStorage.setItem(storageKey(workspaceId), "done");
        } catch {
          /* private mode */
        }
      }
      setOverride({ workspaceId, open: false });
      setStep(0);
      returnFocusRef.current?.focus?.();
    },
    [workspaceId],
  );

  // Move focus into the guide when it opens or changes step, so keyboard users land on the action.
  useEffect(() => {
    if (!open) return;
    const primary =
      dialogRef.current?.querySelector<HTMLElement>("[data-tour-primary]") ??
      dialogRef.current?.querySelector<HTMLElement>("button");
    primary?.focus();
  }, [open, step]);

  // Remember what had focus so closing the guide puts the user back where they were.
  useEffect(() => {
    if (open && returnFocusRef.current === null) {
      returnFocusRef.current = document.activeElement as HTMLElement | null;
    }
    if (!open) returnFocusRef.current = null;
  }, [open]);

  useEffect(() => {
    const onOpen = () => {
      setStep(0);
      setOverride({ workspaceId, open: true });
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, [workspaceId]);

  useEffect(() => {
    if (!open) return;
    const place = () => {
      const node = visibleTarget(STEPS[step].target);
      if (!node) {
        setBox(null);
        return;
      }
      const rect = node.getBoundingClientRect();
      setBox({
        top: Math.max(8, rect.top - 6),
        left: Math.max(8, rect.left - 6),
        width: rect.width + 12,
        height: rect.height + 12,
      });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, step]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, finish]);

  if (!open) return null;

  const current = STEPS[step];
  const last = step === STEPS.length - 1;

  return (
    <div className="pointer-events-none fixed inset-0 z-[70]">
      {box ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute rounded-2xl border-2 border-brand-indigo shadow-[0_0_0_9999px_#192b7840]"
          style={{ top: box.top, left: box.left, width: box.width, height: box.height }}
        />
      ) : (
        <div aria-hidden="true" className="absolute inset-0 bg-[#192b7840]" />
      )}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="console-tour-title"
        aria-describedby="console-tour-body"
        className="pointer-events-auto absolute inset-x-3 bottom-4 rounded-2xl border border-ink/10 bg-white p-4 shadow-[0_16px_40px_#192b7826] sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[24rem] sm:p-5"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-muted">
          Guide {step + 1} of {STEPS.length}
        </p>
        <h2 id="console-tour-title" className="mt-1 font-display text-xl font-semibold tracking-tight text-brand-indigo">
          {current.title}
        </h2>
        <p id="console-tour-body" className="mt-2 text-sm leading-relaxed text-brand-muted">
          {current.body}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {step > 0 ? (
            <Button type="button" variant="secondary" className="min-h-10" onClick={() => setStep((value) => value - 1)}>
              Back
            </Button>
          ) : null}
          <Button
            type="button"
            className="min-h-10"
            data-tour-primary=""
            onClick={() => {
              if (last) {
                finish(true);
                router.push("/overview");
                return;
              }
              setStep((value) => value + 1);
            }}
          >
            {last ? "Start on Overview" : "Next"}
          </Button>
          <button
            type="button"
            className="ml-auto text-sm font-semibold text-brand-muted underline-offset-2 hover:text-brand-indigo hover:underline"
            onClick={() => finish(true)}
          >
            Skip
          </button>
        </div>
      </div>
    </div>
  );
}
