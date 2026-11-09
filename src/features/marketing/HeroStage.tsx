"use client";

import { useRef, useState } from "react";
import { AeriMascot, type AeriMotion } from "@/components/aeri/AeriMascot";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

export function HeroStage() {
  const [paused, setPaused] = useState(false);
  const [hello, setHello] = useState(false);
  const [hot, setHot] = useState(false);
  const reduced = usePrefersReducedMotion();
  const motion = useRef<AeriMotion>({ x: 0, y: 0, progress: 0 });
  return (
    <div className="hero-stage">
      <svg className="hero-policy-orbits" viewBox="0 0 600 570" fill="none" aria-hidden="true">
        <ellipse cx="300" cy="288" rx="284" ry="216" transform="rotate(-25 300 288)" />
        <ellipse cx="300" cy="288" rx="245" ry="174" transform="rotate(-25 300 288)" />
        <circle cx="70" cy="333" r="4" /><circle cx="512" cy="170" r="4" />
      </svg>
      <div className="hero-stage-label stage-label-request"><span className="stage-dot" />Agent requests</div>
      <div className="hero-stage-label stage-label-policy"><svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m10 2 6 3v5c0 4-6 8-6 8s-6-4-6-8V5l6-3Z" stroke="currentColor" /><path d="m7 9 2 2 4-4" stroke="currentColor" /></svg>Policy governs</div>
      <button className="hero-character" type="button" aria-label="Greet the Aegora mascot" aria-pressed={hello} onClick={() => setHello(value => !value)} onFocus={() => setHot(true)} onBlur={() => setHot(false)} onPointerMove={event => {
        if (reduced || paused || event.pointerType !== "mouse") return;
        const rect = event.currentTarget.getBoundingClientRect();
        motion.current = { x: ((event.clientX - rect.left) / rect.width - .5) * .9, y: ((event.clientY - rect.top) / rect.height - .5) * .7, progress: 0 };
        setHot(true);
      }} onPointerLeave={() => { motion.current = { x: 0, y: 0, progress: 0 }; setHot(false); }}>
        <AeriMascot renderMode={reduced ? "layered" : "auto"} paused={paused || reduced} mood={hello ? "happy" : "idle"} hot={hot} motion={motion} />
      </button>
      <div className="hero-stage-caption"><span>Autonomy, inside your boundaries.</span><button type="button" disabled={reduced} aria-pressed={paused || reduced} onClick={() => setPaused(value => !value)}>{paused || reduced ? "Motion off" : "Pause motion"}</button></div>
    </div>
  );
}
