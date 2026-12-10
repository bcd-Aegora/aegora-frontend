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
    const film = actor.closest<HTMLElement>(".film");
    let prevY = window.scrollY, polledY = window.scrollY, velocity = 0;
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
      }) ? .28 : 1;
      inputRef.current.progress = t;
      velocity += window.scrollY - prevY; prevY = window.scrollY;
      
      let closest = Number(sections[0]?.dataset.chapter ?? 0);
      let distance = Infinity;
      sections.forEach((section) => {
        const rect = section.getBoundingClientRect();
        const delta = Math.abs(rect.top + rect.height / 2 - window.innerHeight / 2);
        if (delta < distance) {
          closest = Number(section.dataset.chapter ?? 0);
          distance = delta;
        }
      });

      film?.style.setProperty("--p", t.toFixed(4));
      if (progressBarRef.current) progressBarRef.current.style.transform = `scaleX(${t})`;
      
      if (closest !== chapter) { chapter = closest; onChapter(closest); }
      if (!settled || paused) { x = targetX; y = targetY; scale = targetScale; settled = true;
        actor.style.transform = `translate3d(${x}px,${y}px,0) scale(${scale})`;
        actor.style.opacity = String(targetOpacity); }
    };
    const tick = (now: number) => {
      // Scroll is read once per frame here instead of through a scroll listener; the layout work
      // in update() only runs when the position actually changed.
      if (window.scrollY !== polledY) { polledY = window.scrollY; update(); }
      // Paused: no physics, but chapters and progress still follow the page.
      if (paused) { frame = requestAnimationFrame(tick); return; }
      const dt = Math.min((now - (last || now)) / 1000, .05); last = now;
      const alpha = 1 - Math.exp(-9 * dt);
      x += (targetX - x) * alpha; y += (targetY - y) * alpha; scale += (targetScale - scale) * alpha;
      inputRef.current.x += (pointerRef.current.x - inputRef.current.x) * alpha;
      inputRef.current.y += (pointerRef.current.y - inputRef.current.y) * alpha;
      opacity += (targetOpacity - opacity) * alpha;
      actor.style.opacity = String(opacity);
      // Scroll speed leans and stretches AERI like a soft body catching up with the page.
      const lean = Math.max(-9, Math.min(9, velocity * 0.05));
      const stretch = Math.min(0.1, Math.abs(velocity) * 0.0016);
      velocity *= Math.exp(-7 * dt);
      if (film) {
        const mx = inputRef.current.x.toFixed(3);
        const my = inputRef.current.y.toFixed(3);

        if (film.style.getPropertyValue("--mx") !== mx) {
          film.style.setProperty("--mx", mx);
        }

        if (film.style.getPropertyValue("--my") !== my) {
          film.style.setProperty("--my", my);
        }
      }
      actor.style.transform = `translate3d(${x + inputRef.current.x * 10}px,${y + inputRef.current.y * 7}px,0) scale(${scale * (1 - stretch * 0.5)},${scale * (1 + stretch)}) rotate(${lean}deg)`;
      frame = requestAnimationFrame(tick);
    };
    const visibility = () => { cancelAnimationFrame(frame); last = 0; if (!document.hidden) frame = requestAnimationFrame(tick); };
    const resize = () => { settled = false; update(); };
    update(); visibility();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", visibility);
    return () => { cancelAnimationFrame(frame); actor.style.transform = ""; actor.style.opacity = ""; film?.style.removeProperty("--p"); film?.style.removeProperty("--mx"); film?.style.removeProperty("--my");
      window.removeEventListener("resize", resize); document.removeEventListener("visibilitychange", visibility); };
  }, [enabled, paused, trackRef, mascotRef, progressBarRef, onChapter]);
  return { inputRef, pointerRef };
}
