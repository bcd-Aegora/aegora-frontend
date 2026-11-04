"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { AeriMotion } from "@/components/aeri/AeriMascot";
import { sampleRoute } from "./chapters";

export function useMarketingMotion({ trackRef, mascotRef, progressBarRef, enabled, paused, onChapter }: {
  trackRef: RefObject<HTMLDivElement | null>; mascotRef: RefObject<HTMLButtonElement | null>;
  progressBarRef: RefObject<HTMLSpanElement | null>; enabled: boolean; paused: boolean;
  onChapter: (chapter: number) => void;
}) {
  const inputRef = useRef<AeriMotion>({ x: 0, y: 0, progress: 0 });
  const pointerRef = useRef({ x: 0, y: 0 });
  useEffect(() => {
    if (!enabled || !trackRef.current || !mascotRef.current) return;
    const container = trackRef.current, actor = mascotRef.current;
    const sections = Array.from(container.querySelectorAll<HTMLElement>("[data-chapter]"));
    let frame = 0, targetX = 0, targetY = 0, targetScale = 1, x = 0, y = 0, scale = 1;
    let targetOpacity = 1, opacity = 1;
    let chapter = -1, last = 0, settled = false;
    const update = () => {
      const top = container.getBoundingClientRect().top + window.scrollY;
      const t = Math.min(1, Math.max(0, (window.scrollY - top) / Math.max(1, container.offsetHeight - window.innerHeight)));
      const mobile = window.innerWidth <= 760;
      const route = sampleRoute(paused ? 0 : t, mobile);
      targetX = route.x * window.innerWidth - actor.offsetWidth / 2;
      targetY = route.y * window.innerHeight - actor.offsetHeight / 2;
      targetScale = route.s;
      // On phones, scrolling copy takes priority over the decorative character.
      const visibleTop = route.y * window.innerHeight - actor.offsetHeight * route.s * .38;
      const visibleBottom = route.y * window.innerHeight + actor.offsetHeight * route.s * .38;
      targetOpacity = mobile && sections.some(section => {
        const copy = section.firstElementChild?.getBoundingClientRect();
        return copy && copy.top < visibleBottom && copy.bottom > visibleTop;
      }) ? .06 : 1;
      inputRef.current.progress = t;
      if (progressBarRef.current) progressBarRef.current.style.transform = `scaleX(${t})`;
      let closest = 0, distance = Infinity;
      sections.forEach((section, i) => {
        const rect = section.getBoundingClientRect();
        const delta = Math.abs(rect.top + rect.height / 2 - window.innerHeight / 2);
        if (delta < distance) { closest = i; distance = delta; }
      });
      if (closest !== chapter) { chapter = closest; onChapter(closest); }
      if (!settled || paused) { x = targetX; y = targetY; scale = targetScale; settled = true;
        actor.style.transform = `translate3d(${x}px,${y}px,0) scale(${scale})`;
        actor.style.opacity = String(targetOpacity); }
    };
    const tick = (now: number) => {
      const dt = Math.min((now - (last || now)) / 1000, .05); last = now;
      const alpha = 1 - Math.exp(-9 * dt);
      x += (targetX - x) * alpha; y += (targetY - y) * alpha; scale += (targetScale - scale) * alpha;
      inputRef.current.x += (pointerRef.current.x - inputRef.current.x) * alpha;
      inputRef.current.y += (pointerRef.current.y - inputRef.current.y) * alpha;
      opacity += (targetOpacity - opacity) * alpha;
      actor.style.opacity = String(opacity);
      actor.style.transform = `translate3d(${x + inputRef.current.x * 10}px,${y + inputRef.current.y * 7}px,0) scale(${scale})`;
      frame = requestAnimationFrame(tick);
    };
    const visibility = () => { cancelAnimationFrame(frame); last = 0; if (!document.hidden && !paused) frame = requestAnimationFrame(tick); };
    const resize = () => { settled = false; update(); };
    update(); visibility();
    window.addEventListener("scroll", update, { passive: true }); window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", visibility);
    return () => { cancelAnimationFrame(frame); actor.style.transform = ""; actor.style.opacity = "";
      window.removeEventListener("scroll", update); window.removeEventListener("resize", resize); document.removeEventListener("visibilitychange", visibility); };
  }, [enabled, paused, trackRef, mascotRef, progressBarRef, onChapter]);
  return { inputRef, pointerRef };
}
