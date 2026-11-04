"use client";

import { useEffect, useRef, useState } from "react";
import { AeriMascot } from "@/components/aeri/AeriMascot";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

type AuthStageProps = {
  caption: React.ReactNode;
  activity?: "idle" | "typing" | "private" | "error";
};

export function AuthStage({ caption, activity = "idle" }: AuthStageProps) {
  const mascotRef = useRef<HTMLButtonElement>(null);
  const motion = useRef({
    ox: 0,
    oy: 0,
    tx: 0,
    ty: 0,
    tilt: 0,
    targetTilt: 0,
    squash: 1,
    targetSquash: 1,
  });
  const gaze = useRef({ x: 0, y: 0, progress: 0 });
  const activityRef = useRef(activity);
  const pulseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { activityRef.current = activity; }, [activity]);
  useEffect(() => () => { if (pulseTimer.current) clearTimeout(pulseTimer.current); }, []);
  const reduced = usePrefersReducedMotion();
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    const frame = () => {
      const m = motion.current;
      gaze.current.x = activityRef.current === "private" ? -2.5 : activityRef.current === "typing" ? -.45 : m.tx / 45;
      gaze.current.y = activityRef.current === "typing" ? .18 : m.ty / 45;
      m.ox += (m.tx - m.ox) * 0.15;
      m.oy += (m.ty - m.oy) * 0.15;
      m.tilt += (m.targetTilt - m.tilt) * 0.12;
      m.squash += (m.targetSquash - m.squash) * 0.12;
      if (mascotRef.current) {
        mascotRef.current.style.transform = `translate(${m.ox}px,${m.oy}px) rotate(${m.tilt}deg) scale(${m.squash},${1 / m.squash})`;
      }
      raf = requestAnimationFrame(frame);
    };
    const sync = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(frame);
    };
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => { cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", sync); };
  }, [reduced]);

  const onMove = (event: React.PointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const mx = event.clientX - rect.left - rect.width / 2;
    const my = event.clientY - rect.top - rect.height / 2;
    const m = motion.current;
    m.tx = mx * 0.08;
    m.ty = my * 0.06;
    m.targetTilt = Math.max(-10, Math.min(10, mx * 0.025));
    m.targetSquash = 1.04;
  };

  const onLeave = () => {
    const m = motion.current;
    m.tx = 0;
    m.ty = 0;
    m.targetTilt = 0;
    m.targetSquash = 1;
  };

  return (
    <section
      className="auth-stage"

      onPointerMove={reduced ? undefined : onMove}
      onPointerLeave={reduced ? undefined : onLeave}
    >
      <div className="auth-stageHeading">
        <h2>
          Big possibilities.
          <br />
          Little guardian.
        </h2>
      </div>
      <div className="scene-ring auth-orbitRing" />
      <span className="scene-pearl scene-pearl--opal auth-pearlOne" data-drift="a" />
      <span className="scene-pearl scene-pearl--opal auth-pearlTwo" data-drift="b" />
      <div className="scene-duneFar auth-duneFar" />
      <div className="scene-dune auth-dune" />
      <div className="scene-water auth-water" />
      <button
        type="button"
        aria-label="Say hello to AERI"
        className="auth-mascot"
        ref={mascotRef}
        onClick={() => {
          setPulse(true);
          if (pulseTimer.current) clearTimeout(pulseTimer.current);
          pulseTimer.current = setTimeout(() => setPulse(false), 900);
        }}
      >
        <AeriMascot mood={activity === "error" ? "calm" : pulse ? "happy" : "idle"} pulse={pulse} motion={gaze} renderMode="three" paused={reduced} />
      </button>
      <div className="auth-stageFooter">
        <p className="auth-caption">{caption}</p>
        <span className="auth-stageTag">{activity === "error" ? "Almost. Check the message, then try again." : activity === "private" ? "I’ll look away while your password is visible." : activity === "typing" ? "Take your time. I’m right here." : pulse ? "Hello, human. Lovely to meet you." : "Tap AERI to say hello."}</span>
      </div>
    </section>
  );
}
