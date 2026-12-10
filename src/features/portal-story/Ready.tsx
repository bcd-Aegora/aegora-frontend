"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { AeriMascot } from "@/components/aeri/AeriMascot";
import { AERI_LABELS, type AeriMood } from "@/components/aeri/types";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { Words } from "./Words";
import styles from "./Ready.module.css";

type ReadyProps = {
  mood: AeriMood;
  onMood: (mood: AeriMood) => void;
  /** Screen 2 is revealed (p >= 0.8, with hysteresis). When false it is inert and Aeri idles. */
  active: boolean;
  /** When set on the combined home, "More" scrolls into the marketing continuum. */
  continuumHref?: string;
};

/** M4 float: gentle yoyo bob + roll (percent of the wrapper, so it scales with `--u`). */
const FLOAT = { yPercent: -3.5, rotation: 1.6, duration: 3.2 };
/** M4 tilt: max pointer-driven rotation in degrees (rotationX follows Y, rotationY follows X). */
const TILT = { x: 8, y: 12 };

/** Illustrative only: these change Aeri's expression. They never call preflight or move money. */
const DECISIONS: { id: "allow" | "review" | "block"; label: string; mood: AeriMood }[] = [
  { id: "allow", label: "Allow", mood: "happy" },
  { id: "review", label: "Review", mood: "calm" },
  { id: "block", label: "Block", mood: "shut" },
];

/**
 * Aeri float + pointer tilt (M4). GSAP drives a wrapper *around* `AeriMascot`, so it never fights
 * the mascot's own transform / Three.js canvas. Skipped entirely under reduced motion; the bob is
 * paused while screen 2 is hidden, and the tilt only listens for fine (mouse-like) pointers.
 */
function useAeriFloat(floatRef: React.RefObject<HTMLDivElement | null>, active: boolean) {
  const reduced = usePrefersReducedMotion();
  const bob = useRef<gsap.core.Tween | null>(null);

  useEffect(() => {
    const el = floatRef.current;
    if (!el || reduced) return;

    const ctx = gsap.context(() => {
      gsap.set(el, { transformPerspective: 900 });
      bob.current = gsap.to(el, {
        yPercent: FLOAT.yPercent,
        rotation: FLOAT.rotation,
        duration: FLOAT.duration,
        ease: "sine.inOut",
        yoyo: true,
        repeat: -1,
        paused: true,
      });

      const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
      if (!fine.matches) return;
      const rotateX = gsap.quickTo(el, "rotationX", { duration: 0.6, ease: "power3.out" });
      const rotateY = gsap.quickTo(el, "rotationY", { duration: 0.6, ease: "power3.out" });
      const onMove = (event: PointerEvent) => {
        const nx = (event.clientX / window.innerWidth - 0.5) * 2;
        const ny = (event.clientY / window.innerHeight - 0.5) * 2;
        rotateX(-ny * TILT.x);
        rotateY(nx * TILT.y);
      };
      const onLeave = () => {
        rotateX(0);
        rotateY(0);
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
      return () => {
        window.removeEventListener("pointermove", onMove);
        document.documentElement.removeEventListener("pointerleave", onLeave);
      };
    }, el);

    return () => {
      bob.current = null;
      ctx.revert();
    };
  }, [floatRef, reduced]);

  useEffect(() => {
    bob.current?.paused(!active);
  }, [active, reduced]);
}

/**
 * Screen 2 (z4). Hidden until the pin timeline reveals it. While `active` is false it is also
 * `inert` (and `visibility:hidden` via the scroll fade), so its links/buttons leave the tab order
 * and the accessibility tree; the reveal itself is a paused timeline owned by `Page` (ReadyHooks).
 */
export function Ready({ mood, onMood, active, continuumHref }: ReadyProps) {
  const floatRef = useRef<HTMLDivElement>(null);
  useAeriFloat(floatRef, active);

  return (
    <section
      className={styles.root}
      data-ready="root"
      aria-label="Everything governed"
      inert={!active}
    >
      <span className={styles.wash} aria-hidden="true">
        aegora
      </span>

      <div className={styles.stage}>
        {/* Two visual lines of one heading. Spans are absolute so Aeri can sit between them in z. */}
        <h2 className={styles.heading}>
          <span className={styles.under} data-ready="under">
            <Words text="Everything governed." className={styles.word} />
          </span>{" "}
          <span className={styles.over} data-ready="over">
            <Words text="Before they spend." className={styles.word} />
          </span>
        </h2>

        <div className={styles.aeri} data-ready="aeri">
          <div ref={floatRef} className={styles.float} data-ready="aeri-float">
            <AeriMascot mood={mood} renderMode="auto" paused={!active} />
          </div>
        </div>

        <p className={styles.body} data-ready="body">
          Open a policy, preflight an agent intent, and arrive at ALLOW, REVIEW, or BLOCK with
          reasons you can keep — before any payment attempt.
        </p>

        <div className={styles.actions}>
          <Link href="/developers" className={styles.primary} data-ready="button">
            Try a decision
          </Link>
          <a href={continuumHref ?? "#story"} className={styles.more} data-ready="button">
            More
          </a>
        </div>

        <div className={styles.strip} role="group" aria-label="Decision expressions" data-ready="strip">
          {DECISIONS.map((decision) => (
            <button
              key={decision.id}
              type="button"
              className={styles.decision}
              data-decision={decision.id}
              aria-pressed={mood === decision.mood}
              onClick={() => onMood(decision.mood)}
            >
              <span className={styles.decisionLabel}>{decision.label}</span>
              <span className={styles.decisionHelp}>{AERI_LABELS[decision.mood]}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
