"use client";

import { useEffect, useRef, useState } from "react";
import { AeriMascot } from "@/components/aeri/AeriMascot";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { organizationStageIdleLine, stageVoice, type AuthActivity } from "./stageVoice";
import type { AuthMode } from "./useAuthFlight";

type AuthStageProps = {
  /** The page on screen: picks the words. */
  mode: AuthMode;
  /** The page being switched to: AERI turns its colour as soon as the switch starts. */
  target: AuthMode;
  caption: React.ReactNode;
  activity?: AuthActivity;
  /** When true, stage headings match organization SSO copy (not demo password flow). */
  organizationSignIn?: boolean;
};

export function AuthStage({
  mode,
  target,
  caption,
  activity = "idle",
  organizationSignIn = false,
}: AuthStageProps) {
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
  useEffect(() => {
    activityRef.current = activity;
  }, [activity]);
  useEffect(
    () => () => {
      if (pulseTimer.current) clearTimeout(pulseTimer.current);
    },
    [],
  );
  const reduced = usePrefersReducedMotion();
  const [pulse, setPulse] = useState(false);
  const voice = stageVoice({ activity, greeting: pulse });
  const tagLine =
    organizationSignIn && activity !== "error"
      ? organizationStageIdleLine(pulse)
      : voice.line;

  const bounce = () => {
    setPulse(true);
    if (pulseTimer.current) clearTimeout(pulseTimer.current);
    pulseTimer.current = setTimeout(() => setPulse(false), 900);
  };

  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    const frame = () => {
      const m = motion.current;
      gaze.current.x = activityRef.current === "private" ? -2.5 : activityRef.current === "typing" ? -0.45 : m.tx / 45;
      gaze.current.y = activityRef.current === "typing" ? 0.18 : m.ty / 45;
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
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", sync);
    };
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
    <section className="auth-stage">
      {/* The part of the stage in view. The stage itself is wider, so it can flood the frame. */}
      <div
        className="auth-scene"
        onPointerMove={reduced ? undefined : onMove}
        onPointerLeave={reduced ? undefined : onLeave}
      >
        <div className="scene-horizon auth-horizon" aria-hidden="true" />
        <div className="scene-aurora auth-aurora" aria-hidden="true" />
        <span className="auth-vignette" aria-hidden="true" />
        <div className="auth-stageHeading">
          <h2 key={`${mode}-${organizationSignIn ? "org" : "demo"}`}>
            {organizationSignIn ? (
              <>
                Policy first
                <br />
                Then settle
              </>
            ) : mode === "login" ? (
              <>
                Welcome back
                <br />
                AERI is ready
              </>
            ) : (
              <>
                Start with a boundary
                <br />
                Then invite your team
              </>
            )}
          </h2>
        </div>
        <div className="scene-ring auth-orbitRing" />
        <div className="scene-ring auth-orbitRing auth-orbitRing--inner" />
        <span className="auth-flare" aria-hidden="true" />
        <span className="scene-pearl scene-pearl--opal auth-pearlOne" data-drift="a" />
        <span className="scene-pearl scene-pearl--opal auth-pearlTwo" data-drift="b" />
        <span className="scene-pearl scene-pearl--opal auth-pearlThree" data-drift="c" />
        <div className="auth-ground">
          <div className="scene-duneFar auth-duneFar" />
          <div className="scene-dune auth-dune" />
          <div className="scene-water auth-water" />
        </div>
        <span className="auth-lightLeak" aria-hidden="true" />
        <ol className="auth-stageRing" aria-hidden="true">
          <li>Request</li>
          <li>Policy</li>
          <li>Evidence</li>
        </ol>
        {/* Remounts with each colour change, which replays the ripples. */}
        <span key={`${target}-a`} className="auth-ripple auth-ripple--primary" aria-hidden="true" />
        <span key={`${target}-b`} className="auth-ripple auth-ripple--echo" aria-hidden="true" />
        <span key={`${target}-c`} className="auth-ripple auth-ripple--spark" aria-hidden="true" />
        <button type="button" aria-label="Say hello to AERI" className="auth-mascot" ref={mascotRef} onClick={bounce}>
          {/* Spin lives on an inner layer so pointer gaze transforms on the button stay free. */}
          <span className="auth-mascotSpin">
            <AeriMascot
              tone={target === "signup" ? "lilac" : "opal"}
              mood={voice.mood}
              pulse={pulse}
              motion={gaze}
              renderMode="three"
              paused={reduced}
            />
          </span>
        </button>
        <div className="auth-stageFooter">
          <p className="auth-caption">{caption}</p>
          <span className="auth-stageTag" aria-live="polite">
            {tagLine}
          </span>
        </div>
      </div>
    </section>
  );
}
