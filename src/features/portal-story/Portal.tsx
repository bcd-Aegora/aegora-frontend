"use client";

import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import { CARD_CORNERS, HERO_SIZE, RAIL_PATHS } from "./lib/corners";
import { ORB_OUTCOMES, ORB_SPEED, SEAL_GLYPH, labelLook, orbPose, sealStage } from "@/lib/railOrbs";
import { quadToMatrix3d, lerpQuad, type Point, type Quad } from "./lib/quad";
import { letterbox, portalQuadAt, scrollFrame, type PortalViewport, type ScrollFrame } from "./lib/scroll";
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
  let visible = true;

  const tick = () => {
    frame = 0;
    if (!visible || document.hidden) return;

    apply(view, state);
    frame = requestAnimationFrame(tick);
  };

  const sync = () => {
    cancelAnimationFrame(frame);
    frame = 0;

    if (visible && !document.hidden) {
      frame = requestAnimationFrame(tick);
    }
  };

  const visibilityObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });

  visibilityObserver.observe(layer);
  document.addEventListener("visibilitychange", sync);

  sync();

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    visibilityObserver.disconnect();
    document.removeEventListener("visibilitychange", sync);
  };

}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

// interpolation helper
const RAIL_SAMPLES = 256;

function pointOnRail(points: readonly Point[], t: number): Point {
  const position = clamp01(t) * (points.length - 1);
  const index = Math.floor(position);
  const next = Math.min(index + 1, points.length - 1);
  const fraction = position - index;

  return {
    x: points[index].x + (points[next].x - points[index].x) * fraction,
    y: points[index].y + (points[next].y - points[index].y) * fraction,
  };
}

const ORBS_PER_RAIL = 3;
const ORB_LOOKS = [
  { id: "allow", mid: "#7fd8ee" },
  { id: "review", mid: "#f2c25b" },
  { id: "block", mid: "#ef7f9d" },
] as const;

/** Glass centre in hero-image pixels: where the scroll bloom is anchored at rest. */
const BLOOM_CENTER = {
  x: CARD_CORNERS.reduce((sum, [x]) => sum + x, 0) / CARD_CORNERS.length,
  y: CARD_CORNERS.reduce((sum, [, y]) => sum + y, 0) / CARD_CORNERS.length,
};

/** 0 at rest, ignites across the turn, peaks as the glass settles flat, is gone before the grow ends. */
function bloomLevel(p: number): number {
  const ignite = clamp01(p / 0.4);
  const fade = clamp01((p - 0.5) / 0.28);
  return ignite * ignite * (3 - 2 * ignite) * (1 - fade);
}

/* ---------- Media (z1) ---------- */

type MediaProps = { heroUrl: string; aeriStillUrl: string };

export function PortalMedia({ heroUrl, aeriStillUrl }: MediaProps) {
  const state = usePortalState();
  const layer = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const flash = useRef<HTMLDivElement>(null);
  const bloom = useRef<HTMLDivElement>(null);
  const spot = useRef<HTMLDivElement>(null);
  const flare = useRef<HTMLDivElement>(null);
  const bars = useRef<HTMLDivElement>(null);
  const rails = useRef<SVGSVGElement>(null);
  const cap = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const layerEl = layer.current;
    const boxEl = box.current;
    const lightEl = light.current;
    const flashEl = flash.current;
    const bloomEl = bloom.current;
    const spotEl = spot.current;
    const flareEl = flare.current;
    const barsEl = bars.current;
    const railsEl = rails.current;
    const capEl = cap.current;
    if (!capEl || !railsEl || !barsEl || !layerEl || !boxEl || !lightEl || !flashEl || !bloomEl || !spotEl || !flareEl) return;

    // Payment-rail pulses: orbs ride each ribbon toward the gate. They drift slowly at rest and
    // accelerate as you scroll, so the money visibly rushes through the gate at the verdict.
    const railPaths = Array.from(railsEl.querySelectorAll<SVGPathElement>("[data-rail]"));
    const railLengths = railPaths.map((path) => path.getTotalLength());
    const railPoints = railPaths.map((path, i) => {   // Cache the coordinates
  const length = railLengths[i];
  if (!length) return [];

  return Array.from({ length: RAIL_SAMPLES + 1 }, (_, step) => {
    const point = path.getPointAtLength(
      (length * step) / RAIL_SAMPLES
    );

    return { x: point.x, y: point.y };
  });
});
    const orbs = Array.from(railsEl.querySelectorAll<SVGCircleElement>("[data-orb]"));
    const seals = Array.from(railsEl.querySelectorAll<SVGGElement>("[data-tag]")).map((g) => ({
      g,
      ring: g.querySelector<SVGCircleElement>("circle"),
      lead: g.querySelector<SVGLineElement>("line"),
      glyph: g.querySelector<SVGPathElement>("path"),
      text: g.querySelector<SVGTextElement>("text"),
    }));
    const railEnds = railPaths.map((path, i) => path.getPointAtLength(railLengths[i] ?? 0));
    let phase = 0;
    let lastTime = performance.now();

    return startFrameLoop(layerEl, boxEl, state, (view, s) => {
      const scale = clamp01(s.scale);
      const frame = scrollFrame(s.p);
      // Scroll bloom: god-rays + halo ignite behind the glass as it turns, then yield to the grow.
      const k = view.boxW / HERO_SIZE.w;
      const bx = BLOOM_CENTER.x * k + (view.boxW / 2 - BLOOM_CENTER.x * k) * frame.turn;
      const by = BLOOM_CENTER.y * k + (view.boxH / 2 - BLOOM_CENTER.y * k) * frame.turn;
      const lift = bloomLevel(s.p);
      // 0.7: the photo already carries its own light shafts, so the bloom adds to them, not over them.
      bloomEl.style.opacity = String(scale * lift * 0.7);
      const now = performance.now();
      phase += ((now - lastTime) / 1000) * (0.1 + 1.5 * clamp01(s.p / 0.4));
      lastTime = now;
      if (s.p < 0.88) orbs.forEach((orb) => {
        const rail = Number(orb.dataset.orb);
        const slot = Number(orb.dataset.slot);
        const path = railPaths[rail];
        const length = railLengths[rail];
        if (!path || !length) return;
        const life = phase * ORB_SPEED + slot / ORBS_PER_RAIL;
        const outcome = ORB_OUTCOMES[(Math.floor(life) + rail + slot) % ORB_OUTCOMES.length];
        const pose = orbPose(outcome, life - Math.floor(life));
        const points = railPoints[pose.leg === "in" ? rail : 1 - rail]; // Replace the expensive calls: let point: DOMPoint;
if (!points || points.length < 2) return;

const point = pointOnRail(
  points,
  pose.leg === "in" ? pose.t : 1 - pose.t
);
        orb.setAttribute("cx", point.x.toFixed(1));
        orb.setAttribute("cy", point.y.toFixed(1));
        orb.setAttribute("r", pose.r.toFixed(1));
        orb.setAttribute("fill", `url(#portal-orb-${pose.look})`);
        orb.style.opacity = String(pose.opacity);
        const seal = seals.find(({ g }) => g.dataset.tag === orb.dataset.orb && g.dataset.slot === orb.dataset.slot);
        const gate = railEnds[rail];
        if (seal?.ring && seal.glyph && seal.text && gate) {
          const stage = sealStage(pose.tag);
          const look = labelLook(pose.label);
          if (seal.g.dataset.look !== look) {
            seal.g.dataset.look = look;
            seal.glyph.setAttribute("d", SEAL_GLYPH[look]);
          }
          const word = pose.label ?? "";
          if (seal.text.textContent !== word) seal.text.textContent = word;
          // Sits in the open sky beside the glass, above each rail: nothing is written on the mirror, and the
          // patch is clear of the headline, the paragraph and the buttons.
          seal.g.setAttribute("transform", `translate(${(gate.x + (rail === 0 ? -34 : 34)).toFixed(1)} ${(gate.y - 128).toFixed(1)})`);
          seal.g.style.opacity = pose.tag > 0.01 ? "1" : "0";
          seal.ring.style.strokeDashoffset = String(100 * (1 - stage.ring));
          if (seal.lead) seal.lead.style.strokeDashoffset = String(100 * (1 - stage.glyph));
          seal.glyph.style.strokeDashoffset = String(100 * (1 - stage.glyph));
          seal.text.style.opacity = String(stage.text);
          seal.text.style.letterSpacing = `${stage.spacing.toFixed(3)}em`;
        }
      });
      capEl.style.opacity = String(scale * clamp01(frame.light) * (1 - clamp01(s.p / 0.2)));
      barsEl.style.setProperty("--bars", letterbox(s.p).toFixed(3));
      // Product spotlight: a soft key light from above that already pools on the glass at rest,
      // swells with the bloom, and yields as the portal grows.
      spotEl.style.opacity = String(scale * (0.5 + 0.5 * lift) * clamp01(frame.light));
      spotEl.style.transform = `translate(${bx.toFixed(1)}px, ${by.toFixed(1)}px) translate(-50%, -50%)`;
      // Anamorphic streak: one horizontal flare sweeps across the glass as the verdict lands.
      const sweep = clamp01((s.p - 0.3) / 0.22);
      const streak = Math.sin(Math.PI * sweep);
      flareEl.style.opacity = String(scale * streak);
      flareEl.style.transform = `translate(${(bx + (sweep - 0.5) * view.boxW * 0.32).toFixed(1)}px, ${by.toFixed(1)}px) translate(-50%, -50%) scaleX(${(0.6 + 0.6 * streak).toFixed(3)})`;
      bloomEl.style.transform = `translate(${bx.toFixed(1)}px, ${by.toFixed(1)}px) translate(-50%, -50%) scale(${(0.55 + 0.75 * frame.turn).toFixed(3)}) rotate(${(s.p * 38).toFixed(2)}deg)`;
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
        <svg
          ref={rails}
          className={styles.rails}
          viewBox={`0 0 ${HERO_SIZE.w} ${HERO_SIZE.h}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            {ORB_LOOKS.map(({ id, mid }) => (
              <radialGradient key={id} id={`portal-orb-${id}`}>
                <stop offset="0" stopColor="#fff" stopOpacity="1" />
                <stop offset="0.4" stopColor={mid} stopOpacity="0.9" />
                <stop offset="1" stopColor={mid} stopOpacity="0" />
              </radialGradient>
            ))}
          </defs>
          {RAIL_PATHS.map((d, rail) => (
            <g key={d}>
              <path data-rail d={d} fill="none" stroke="none" />
              {Array.from({ length: ORBS_PER_RAIL }, (_, slot) => (
                <circle key={`c${slot}`} data-orb={rail} data-slot={slot} r="10" fill="url(#portal-orb-allow)" opacity="0" />
              ))}
              {Array.from({ length: ORBS_PER_RAIL }, (_, slot) => (
                <g key={`t${slot}`} data-tag={rail} data-slot={slot} className={styles.seal} opacity="1">
                  <line className={styles.sealLead} x1={rail === 0 ? 18 : -18} x2={rail === 0 ? 30 : -30} pathLength="100" />
                  <circle className={styles.sealRing} r="13" pathLength="100" />
                  <path className={styles.sealGlyph} pathLength="100" />
                  <text
                    className={styles.sealText}
                    textAnchor={rail === 0 ? "end" : "start"}
                    x={rail === 0 ? -24 : 24}
                    y="0"
                    dominantBaseline="central"
                  />
                </g>
              ))}
            </g>
          ))}
        </svg>
        <div ref={spot} className={styles.spot} aria-hidden="true" />
        <div ref={bloom} className={styles.bloom} aria-hidden="true">
          <span className={styles.rays} />
          <span className={styles.halo} />
        </div>
        <span ref={cap} className={styles.gateCaption} aria-hidden="true">Policy check</span>
        <div ref={flare} className={styles.flare} aria-hidden="true" />
        <div ref={light} className={styles.light} data-portal-light style={{ width: PLANE_W, height: PLANE_H }}>
          <div className={styles.glass} />
          <div ref={flash} className={styles.flash} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.aeri} src={aeriStillUrl} alt="" draggable={false} data-portal-aeri />
          <span className={styles.floor} aria-hidden="true" />
        </div>
      </div>
      <div className={styles.shade} aria-hidden="true" />
      <div className={styles.grade} aria-hidden="true" />
      <div ref={bars} className={styles.bars} aria-hidden="true" />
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
