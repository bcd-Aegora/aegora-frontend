"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { AeriMascot, type AeriMotion } from "@/components/aeri/AeriMascot";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

/** Local navigation companion, not a chatbot or financial decision maker. */
export function MiniAeri({ visible }: { visible: boolean }) {
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const motion = useRef<AeriMotion>({ x: 0, y: 0, progress: 0 });
  const reduced = usePrefersReducedMotion();
  if (!visible || dismissed) return null;
  return <aside className="mini-aeri" aria-label="AERI page guide">
    {open && <div className="mini-aeri-panel" id="mini-aeri-guide">
      <div className="mini-aeri-heading"><strong>A little guidance?</strong><button type="button" onClick={() => setOpen(false)} aria-label="Close AERI guidance">×</button></div>
      <p>Explore how a request becomes a decision. These examples never move funds.</p>
      <a href="#playground" onClick={() => setOpen(false)}>Try the payment rules →</a>
      <Link href="/developers">Follow a request to its evidence →</Link>
      <button type="button" className="mini-aeri-dismiss" onClick={() => setDismissed(true)}>Hide AERI for this visit</button>
    </div>}
    <button className="mini-aeri-launcher" type="button" aria-label={open ? "Close AERI page guide" : "Open AERI page guide"} aria-expanded={open} aria-controls={open ? "mini-aeri-guide" : undefined} onClick={() => setOpen(value => !value)} onPointerMove={event => {
      if (reduced || event.pointerType !== "mouse") return;
      const box = event.currentTarget.getBoundingClientRect();
      motion.current = { x: (event.clientX - box.left) / box.width - .5, y: (event.clientY - box.top) / box.height - .5, progress: 0 };
    }} onPointerLeave={() => { motion.current = { x: 0, y: 0, progress: 0 }; }}>
      <AeriMascot renderMode="three" mood={open ? "happy" : "idle"} motion={motion} paused={reduced} />
      <span className="mini-aeri-label">Need a hand?</span>
    </button>
  </aside>;
}
