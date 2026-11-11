"use client";

import { useEffect, useRef } from "react";
import styles from "./Cursor.module.css";

/** Fraction of the remaining distance covered per 60 fps frame (spec M6: 30%). */
const EASE_PER_FRAME = 0.3;
/** Stop the rAF loop once the ring is within this many px of the pointer. */
const REST_EPSILON = 0.1;
/** Cap dt so a backgrounded tab resuming does not teleport the ring. */
const MAX_DT = 0.1;

/**
 * Decorative follower ring (fine pointers only; CSS also hides it otherwise). Never replaces the
 * native cursor, so it cannot hide focus or hit targets. Pointer position is written to the
 * element directly in a rAF loop, never through React state. The loop only runs while the ring
 * is catching up, and easing is time-based so 60 / 120 / 144 Hz displays feel identical.
 * Hidden until the first pointer move and again when the pointer leaves the window.
 */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");

    let frame = 0;
    let last = 0;
    let tx = -100;
    let ty = -100;
    let x = tx;
    let y = ty;
    let seen = false;
    let attached = false;

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, MAX_DT);
      last = now;
      // Frame-rate independent form of "close 30% of the gap each 60 fps frame".
      const k = 1 - Math.pow(1 - EASE_PER_FRAME, dt * 60);
      x += (tx - x) * k;
      y += (ty - y) * k;
      const settled = Math.abs(tx - x) < REST_EPSILON && Math.abs(ty - y) < REST_EPSILON;
      if (settled) {
        x = tx;
        y = ty;
      }
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      frame = settled ? 0 : requestAnimationFrame(tick);
    };

    const wake = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      tx = event.clientX;
      ty = event.clientY;
      const target = event.target instanceof Element ? event.target : null;
      el.dataset.hover = target?.closest("a, button, summary") ? "true" : "false";
      if (!seen) {
        seen = true;
        x = tx;
        y = ty;
        el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        el.dataset.visible = "true";
      }
      wake();
    };
    // `relatedTarget === null` means the pointer left the document (not just one element).
    const onOut = (event: MouseEvent) => {
      if (event.relatedTarget) return;
      el.dataset.visible = "false";
      seen = false;
    };

    const attach = () => {
      if (attached) return;
      attached = true;
      window.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("mouseout", onOut);
    };
    const detach = () => {
      if (!attached) return;
      attached = false;
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("mouseout", onOut);
      cancelAnimationFrame(frame);
      frame = 0;
      seen = false;
      el.dataset.visible = "false";
    };
    const sync = () => (fine.matches ? attach() : detach());

    sync();
    fine.addEventListener("change", sync);

    return () => {
      fine.removeEventListener("change", sync);
      detach();
    };
  }, []);

  return (
    <div ref={ref} className={styles.root} data-cursor data-visible="false" aria-hidden="true">
      <span className={styles.ring} />
    </div>
  );
}
