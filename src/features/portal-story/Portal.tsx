"use client";

import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import { CARD_CORNERS, HERO_SIZE } from "./lib/corners";
import { quadToMatrix3d, lerpQuad, type Point, type Quad } from "./lib/quad";
import { portalQuadAt, scrollFrame, type PortalViewport, type ScrollFrame } from "./lib/scroll";
import type { PortalState } from "./lib/types";
import styles from "./Portal.module.css";

/**
 * Portal = one shared PortalState, two layers that straddle the hero copy:
 *   <PortalProvider>
 *     <PortalMedia/>   z1  photo + frame light + still Aeri
 *     <HeroCopy/>      z2
 *     <PortalOver/>    z3  portal rim / fill
 *   </PortalProvider>
 * Both layers run their own rAF loop that only reads the mutable state (never React state).
 */

const PortalContext = createContext<PortalState | null>(null);

export function PortalProvider({ state, children }: { state: PortalState; children: ReactNode }) {
  return <PortalContext.Provider value={state}>{children}</PortalContext.Provider>;
}

function usePortalState(): PortalState {
  const state = useContext(PortalContext);
  if (!state) throw new Error("PortalMedia/PortalOver must render inside <PortalProvider>");
  return state;
}

/* ---------- geometry ---------- */

// Plane height is arbitrary (matrix3d maps it onto the quad); width follows the glass opening's
// aspect so still-Aeri inside the plane is not squashed by the mapping.
const [TL, TR, , BL] = CARD_CORNERS;
const CARD_W = TR[0] - TL[0];
const CARD_H = BL[1] - TL[1];
const PLANE_H = 1024;
const PLANE_W = Math.round((PLANE_H * CARD_W) / CARD_H);

/** Glass opening corners in photo-box space (px), at rest (face = 1). */
function baseQuad(boxW: number): Quad {
  const k = boxW / HERO_SIZE.w;
  return CARD_CORNERS.map(([x, y]) => ({ x: x * k, y: y * k })) as Quad;
}

/** Pre-turn pose: narrower with a slight perspective taper. face 0 -> folded, face 1 -> at rest. */
function foldedQuad(base: Quad): Quad {
  const cx = (base[0].x + base[1].x) / 2;
  const cy = (base[0].y + base[3].y) / 2;
  const squeeze = (p: Point, narrow: number, shorten: number): Point => ({
    x: cx + (p.x - cx) * narrow,
    y: cy + (p.y - cy) * shorten,
  });
  return [
    squeeze(base[0], 0.4, 0.9),
    squeeze(base[1], 0.4, 1),
    squeeze(base[2], 0.4, 1),
    squeeze(base[3], 0.4, 0.9),
  ];
}

/**
 * Glass-opening matrix for the current frame: intro fold (`face`) -> scroll turn -> scroll grow.
 * Media's light plane and Over's rim both call this with the same inputs, so they stay glued.
 */
function portalMatrix(view: PortalViewport, state: PortalState, frame: ScrollFrame): string {
  const base = baseQuad(view.boxW);
  const t = Math.min(1, Math.max(0, state.face));
  const rest = lerpQuad(foldedQuad(base), base, t);
  return quadToMatrix3d(PLANE_W, PLANE_H, portalQuadAt(rest, view, frame));
}

/** Photo-box CSS transform: intro zoom-in (scale) times the scroll dolly. */
function boxTransform(scale: number, dolly: number, px = 0, py = 0): string {
  return `translate(-50%, -50%) translate3d(${(px * -18).toFixed(2)}px, ${(py * -12).toFixed(2)}px, 0) scale(${(1 + (1 - scale) * 0.12) * dolly})`;
}

/**
 * Runs `apply` every frame with the photo box and viewport (layer) layout sizes. Returns cleanup.
 * ResizeObserver caches both sizes so the loop never forces layout.
 */
function startFrameLoop(
  layer: HTMLElement,
  box: HTMLElement,
  state: PortalState,
  apply: (view: PortalViewport, state: PortalState) => void,
): () => void {
  const view: PortalViewport = {
    boxW: box.offsetWidth,
    boxH: box.offsetHeight,
    vw: layer.clientWidth,
    vh: layer.clientHeight,
    drop: box.offsetTop - layer.clientHeight / 2,
  };
  const observer = new ResizeObserver(() => {
    view.drop = box.offsetTop - layer.clientHeight / 2;
    view.boxW = box.offsetWidth;
    view.boxH = box.offsetHeight;
    view.vw = layer.clientWidth;
    view.vh = layer.clientHeight;
  });
  observer.observe(box);
  observer.observe(layer);
  let frame = 0;
  const tick = () => {
    apply(view, state);
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
  };
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/* ---------- Media (z1) ---------- */

type MediaProps = { heroUrl: string; aeriStillUrl: string };

export function PortalMedia({ heroUrl, aeriStillUrl }: MediaProps) {
  const state = usePortalState();
  const layer = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const flash = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layerEl = layer.current;
    const boxEl = box.current;
    const lightEl = light.current;
    const flashEl = flash.current;
    if (!layerEl || !boxEl || !lightEl || !flashEl) return;

    return startFrameLoop(layerEl, boxEl, state, (view, s) => {
      const scale = clamp01(s.scale);
      const frame = scrollFrame(s.p);
      layerEl.style.opacity = String(scale);
      // Photo eases from slightly zoomed-in (scale 0) to rest (scale 1), then dollies in with scroll.
      boxEl.style.transform = boxTransform(scale, frame.dolly, s.px, s.py);
      lightEl.style.transform = portalMatrix(view, s, frame);
      // Frame light + still Aeri ride the portal, then fade before it fills the viewport.
      lightEl.style.opacity = String(scale * clamp01(frame.light));
      flashEl.style.opacity = String(clamp01(s.flash));
    });
  }, [state]);

  return (
    <div ref={layer} className={styles.media} data-portal-media>
      <div ref={box} className={styles.photoBox}>
        {/* Object URL from loadImages; next/image cannot optimise blob: sources. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={styles.photo} src={heroUrl} alt="" draggable={false} />
        <div ref={light} className={styles.light} data-portal-light style={{ width: PLANE_W, height: PLANE_H }}>
          <div className={styles.glass} />
          <div ref={flash} className={styles.flash} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.aeri} src={aeriStillUrl} alt="" draggable={false} data-portal-aeri />
          <span className={styles.floor} aria-hidden="true" />
        </div>
      </div>
      <div className={styles.shade} aria-hidden="true" />
    </div>
  );
}

/* ---------- Over (z3) ---------- */

export function PortalOver() {
  const state = usePortalState();
  const layer = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const plane = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layerEl = layer.current;
    const boxEl = box.current;
    const planeEl = plane.current;
    const fillEl = fill.current;
    if (!layerEl || !boxEl || !planeEl || !fillEl) return;

    return startFrameLoop(layerEl, boxEl, state, (view, s) => {
      const scale = clamp01(s.scale);
      const frame = scrollFrame(s.p);
      boxEl.style.transform = boxTransform(scale, frame.dolly, s.px, s.py);
      planeEl.style.transform = portalMatrix(view, s, frame);
      // Rim fades in as scroll starts; at p = 0 the photo's own glass frame is what you see.
      layerEl.style.opacity = String(scale * clamp01(frame.rim));
      // Pearl fill takes over as the portal grows, so Ready fades in on a clean surface.
      fillEl.style.opacity = String(clamp01(frame.fill));
    });
  }, [state]);

  return (
    <div ref={layer} className={styles.over} data-portal-over aria-hidden="true">
      <div ref={box} className={styles.photoBox}>
        <div ref={plane} className={styles.rim} style={{ width: PLANE_W, height: PLANE_H }}>
          <div ref={fill} className={styles.fill} />
        </div>
      </div>
    </div>
  );
}
