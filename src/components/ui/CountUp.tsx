"use client";

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

type Props = { value: number; decimals?: number; duration?: number };

/**
 * Counts toward `value` (from the last value shown) so a changing number draws the eye.
 * Writes straight to the DOM node, so no React re-render happens per frame.
 * With reduced motion, or no change, it just shows the final number.
 */
export function CountUp({ value, decimals = 0, duration = 900 }: Props) {
  const node = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const el = node.current;
    if (!el) return;
    const from = shown.current;
    const write = (n: number) => {
      shown.current = n;
      el.textContent = n.toFixed(decimals);
    };
    if (reduced || from === value) {
      write(value);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      write(from + (value - from) * (1 - Math.pow(1 - t, 4)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, decimals, duration, reduced]);

  return (
    <span ref={node} suppressHydrationWarning>
      {value.toFixed(decimals)}
    </span>
  );
}
