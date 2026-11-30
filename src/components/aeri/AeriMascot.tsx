"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { AERI_LABELS, type AeriMood, type AeriTone } from "./types";
import type { AeriScene } from "./createAeriScene";

export type AeriRenderMode = "auto" | "layered" | "three";
export type AeriMotion = { x: number; y: number; progress: number };
type Props = {
  mood?: AeriMood;
  tone?: AeriTone;
  hot?: boolean;
  pulse?: boolean;
  eyeOffset?: { x: number; y: number };
  className?: string;
  renderMode?: AeriRenderMode;
  motion?: React.RefObject<AeriMotion>;
  paused?: boolean;
  /** 0 (default) = off. Enables random playful idle behaviors; larger = more frequent. */
  idleLife?: number;
  /** Placeholder / fallback artwork. Defaults to the brand mark; pass a still matched to the 3D first frame for a seamless handoff. */
  artworkSrc?: string;
  onRendererChange?: (renderer: "layered" | "three" | "unavailable") => void;
};

function hasWebGL(): boolean {
  try {
    const probe = document.createElement("canvas");
    return Boolean(probe.getContext("webgl2") || probe.getContext("webgl"));
  } catch {
    return false;
  }
}

export function AeriMascot({
  mood = "idle",
  tone = "opal",
  hot = false,
  pulse = false,
  eyeOffset,
  className = "",
  renderMode = "layered",
  motion,
  paused = false,
  idleLife = 0,
  artworkSrc = "/aeri/aegora-brand-mark.png",
  onRendererChange,
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<AeriScene | null>(null);
  const latest = useRef({ mood, tone, hot, pulse, paused, idleLife, onRendererChange });
  const [ready, setReady] = useState(false);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    latest.current = { mood, tone, hot, pulse, paused, idleLife, onRendererChange };
    scene.current?.setMood(mood);
    scene.current?.setTone(tone);
    scene.current?.setPointer(motion?.current.x ?? 0, motion?.current.y ?? 0, hot, pulse);
    scene.current?.setIdleLife(paused || reduced ? 0 : idleLife);
    scene.current?.setActive(!paused && !reduced);
  }, [mood, tone, hot, pulse, paused, idleLife, onRendererChange, reduced, motion]);

  useEffect(() => {
    const device = navigator as Navigator & {
      connection?: { saveData?: boolean };
      deviceMemory?: number;
    };
    const lightDevice =
      device.connection?.saveData ||
      (device.hardwareConcurrency > 0 && device.hardwareConcurrency <= 2) ||
      (device.deviceMemory !== undefined && device.deviceMemory <= 2);
    if (renderMode === "layered" || (renderMode === "auto" && lightDevice)) {
      latest.current.onRendererChange?.("layered");
      return;
    }
    // Skip the three.js download entirely when this browser cannot create a WebGL context.
    if (!hasWebGL()) {
      latest.current.onRendererChange?.("unavailable");
      return;
    }
    let cancelled = false;
    let instance: AeriScene | null = null;
    const load = () => {
      // Fetch the model in parallel with the three.js chunk instead of after it.
      void fetch("/aeri/aeri.glb").catch(() => undefined);
      return import("./createAeriScene")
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
          latest.current.tone,
        );
        scene.current = instance;
        instance?.setMood(latest.current.mood);
        instance?.setTone(latest.current.tone);
        instance?.setIdleLife(latest.current.paused || reduced ? 0 : latest.current.idleLife);
        instance?.setActive(!latest.current.paused && !reduced);
      })
      .catch(() => {
        if (!cancelled) {
          setReady(false);
          latest.current.onRendererChange?.("unavailable");
        }
      });
    };
    // Wait until the browser is idle so the 3D download never competes with first paint.
    const idleId =
      typeof window.requestIdleCallback === "function"
        ? window.requestIdleCallback(() => void load(), { timeout: 400 })
        : window.setTimeout(() => void load(), 150);
    return () => {
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idleId);
      else window.clearTimeout(idleId);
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
      data-tone={tone}
      data-hot={hot}
      data-pulse={pulse}
      data-renderer={showThree ? "three" : "layered"}
      style={{ "--ex": `${eyeOffset?.x ?? 0}px`, "--ey": `${eyeOffset?.y ?? 0}px` } as CSSProperties}
    >
      <span className="aeri-shadow" aria-hidden="true" />
      <Image
        className={`aeri-layer aeri-artwork ${showThree ? "aeri-concealed" : ""}`}
        src={artworkSrc}
        width={1254}
        height={1254}
        alt=""
        loading="eager"
        sizes="(max-width: 760px) 73vw, 44vw"
        draggable={false}
      />
      <canvas
        ref={canvas}
        className={`aeri-layer ${showThree ? "aeri-visible" : "aeri-concealed"}`}
        aria-hidden="true"
      />
    </div>
  );
}
