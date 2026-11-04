"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { AERI_LABELS, type AeriMood } from "./types";
import type { AeriScene } from "./createAeriScene";

export type AeriRenderMode = "auto" | "layered" | "three";
export type AeriMotion = { x: number; y: number; progress: number };
type Props = {
  mood?: AeriMood;
  hot?: boolean;
  pulse?: boolean;
  eyeOffset?: { x: number; y: number };
  className?: string;
  renderMode?: AeriRenderMode;
  motion?: React.RefObject<AeriMotion>;
  paused?: boolean;
  onRendererChange?: (renderer: "layered" | "three" | "unavailable") => void;
};

export function AeriMascot({
  mood = "idle",
  hot = false,
  pulse = false,
  eyeOffset,
  className = "",
  renderMode = "layered",
  motion,
  paused = false,
  onRendererChange,
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<AeriScene | null>(null);
  const latest = useRef({ mood, hot, pulse, paused, onRendererChange });
  const [ready, setReady] = useState(false);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    latest.current = { mood, hot, pulse, paused, onRendererChange };
    scene.current?.setMood(mood);
    scene.current?.setPointer(motion?.current.x ?? 0, motion?.current.y ?? 0, hot, pulse);
    scene.current?.setActive(!paused && !reduced);
  }, [mood, hot, pulse, paused, onRendererChange, reduced, motion]);

  useEffect(() => {
    const device = navigator as Navigator & {
      connection?: { saveData?: boolean };
      deviceMemory?: number;
    };
    const lightDevice =
      device.connection?.saveData ||
      (device.hardwareConcurrency > 0 && device.hardwareConcurrency <= 4) ||
      (device.deviceMemory !== undefined && device.deviceMemory <= 4);
    if (renderMode === "layered" || (renderMode === "auto" && lightDevice)) {
      latest.current.onRendererChange?.("layered");
      return;
    }
    let cancelled = false;
    let instance: AeriScene | null = null;
    import("./createAeriScene")
      .then(({ createAeriScene }) => {
        if (cancelled || !canvas.current) return;
        instance = createAeriScene(
          canvas.current,
          () => {
            if (!cancelled) {
              setReady(true);
              latest.current.onRendererChange?.("three");
            }
          },
          () => {
            if (!cancelled) {
              setReady(false);
              latest.current.onRendererChange?.("unavailable");
            }
          },
        );
        scene.current = instance;
        instance?.setMood(latest.current.mood);
        instance?.setActive(!latest.current.paused && !reduced);
      })
      .catch(() => {
        if (!cancelled) {
          setReady(false);
          latest.current.onRendererChange?.("unavailable");
        }
      });
    return () => {
      cancelled = true;
      instance?.dispose();
      scene.current = null;
      setReady(false);
    };
  }, [renderMode, reduced]);

  useEffect(() => {
    const el = root.current;
    if (!el || reduced || paused || !motion) return;
    let frame = 0;
    let visible = true;
    const tick = () => {
      const { x, y, progress } = motion.current;
      el.style.transform = `perspective(900px) rotateX(${-y * 9}deg) rotateY(${x * 14}deg)`;
      scene.current?.setPointer(x, y, latest.current.hot, latest.current.pulse);
      scene.current?.setProgress(progress);
      frame = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      if (visible && !document.hidden) frame = requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(el);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      el.style.transform = "";
    };
  }, [motion, paused, reduced]);

  const showThree = ready && renderMode !== "layered";

  return (
    <div
      ref={root}
      className={`aeri-root ${className}`.trim()}
      role="img"
      aria-label={AERI_LABELS[mood]}
      data-mood={mood}
      data-hot={hot}
      data-pulse={pulse}
      data-renderer={showThree ? "three" : "layered"}
      style={{ "--ex": `${eyeOffset?.x ?? 0}px`, "--ey": `${eyeOffset?.y ?? 0}px` } as CSSProperties}
    >
      <span className="aeri-shadow" aria-hidden="true" />
      {renderMode === "layered" ? (
        <Image
          className={`aeri-layer aeri-artwork ${showThree ? "aeri-concealed" : ""}`}
          src="/aeri/aegora-brand-mark.png"
          width={1254}
          height={1254}
          alt=""
          loading="eager"
          sizes="(max-width: 760px) 73vw, 44vw"
          draggable={false}
        />
      ) : (
        <span className={`aeri-orb ${showThree ? "aeri-concealed" : ""}`} aria-hidden="true">
          <i />
          <i />
        </span>
      )}
      <canvas
        ref={canvas}
        className={`aeri-layer ${showThree ? "aeri-visible" : "aeri-concealed"}`}
        aria-hidden="true"
      />
    </div>
  );
}
