"use client";

import { useEffect, useRef, type ReactNode } from "react";

type Props = {
  /** Accessible name of the panel. */
  label: string;
  /** Escape, a click on the backdrop. The caller decides whether to close or ask about unsaved edits first. */
  onRequestClose: () => void;
  /** The dialog has closed without going through onRequestClose; tell the parent so its state follows. */
  onClosed: () => void;
  width?: "md" | "lg";
  children: ReactNode;
};

const WIDTH = { md: "max-w-[34rem]", lg: "max-w-[40rem]" } as const;

/**
 * Right-side panel for the console. A native modal <dialog> supplies the focus trap, Escape and
 * backdrop; this adds the shared look, page-scroll lock and one eased entrance (see .ui-drawer in
 * globals.css). Mount it per record (key by id) so local state never leaks between records.
 */
export function Drawer({ label, onRequestClose, onClosed, width = "md", children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      // showModal focuses the first button (Close) and draws a ring on it; start on the panel instead.
      dialog.focus({ preventScroll: true });
    }
  }, []);

  // A modal dialog does not lock page scroll by itself.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      tabIndex={-1}
      onCancel={(event) => {
        event.preventDefault();
        onRequestClose();
      }}
      /* Safety net for closes the browser performs without onCancel. Does not re-open the dialog. */
      onClose={() => {
        if (!ref.current?.open) onClosed();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onRequestClose();
      }}
      className={`ui-drawer fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full overflow-y-auto bg-brand-pearl p-0 text-ink shadow-[-24px_0_60px_-20px_#192b784d] outline-none backdrop:bg-[#121f5c]/45 ${WIDTH[width]}`}
    >
      {children}
    </dialog>
  );
}
