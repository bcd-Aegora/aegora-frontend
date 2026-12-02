"use client";

import { useEffect, useRef, type ReactNode } from "react";

type Props = {
  /** Accessible name of the dialog. */
  label: string;
  /** Escape or backdrop click. The caller decides whether to close or ask about unsaved edits first. */
  onRequestClose: () => void;
  /** The dialog has closed without going through onRequestClose; tell the parent so its state follows. */
  onClosed: () => void;
  width?: "md" | "lg";
  children: ReactNode;
};

const WIDTH = { md: "max-w-[32rem]", lg: "max-w-[40rem]" } as const;

/**
 * Centered panel for focused console tasks. A native modal <dialog> supplies the focus trap,
 * Escape and backdrop; this adds the shared look, page-scroll lock and one eased entrance
 * (see .ui-modal in globals.css). Mount it per record (key by id) so local state never leaks.
 */
export function Modal({ label, onRequestClose, onClosed, width = "md", children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      // showModal focuses the first button; start on the panel instead.
      dialog.focus({ preventScroll: true });
    }
  }, []);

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
      onClose={() => {
        if (!ref.current?.open) onClosed();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onRequestClose();
      }}
      className={`ui-modal fixed inset-0 m-auto flex h-fit max-h-[min(40rem,calc(100dvh-2rem))] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-[22px] bg-[var(--surface)] p-0 text-ink shadow-[0_24px_60px_-20px_#192b7866] outline-none backdrop:bg-ink-deep/45 ${WIDTH[width]}`}
    >
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
    </dialog>
  );
}
