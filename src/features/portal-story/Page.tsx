"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Cursor } from "./Cursor";
import { HeroCopy } from "./HeroCopy";
import { AERI_STILL_SRC, HERO_SRC } from "./lib/corners";
import { prewarmAeri } from "@/components/aeri/prewarm";
import { loadImages } from "./lib/loadImages";
import {
  heroFrame,
  isNavDark,
  readyOpacity,
  reducedHeroOpacity,
  reducedReadyOpacity,
} from "./lib/scroll";
import { readHomeChrome, writeHomeChrome } from "@/lib/homeChrome";
import { createPortalState, type PortalState } from "./lib/types";
import { Nav, type NavActive, type NavTheme } from "./Nav";
import { PortalMedia, PortalOver, PortalProvider } from "./Portal";
import { Preloader } from "./Preloader";
import { Eclipse } from "./Eclipse";
import "./styles/tokens.css";
import "./styles/global.css";
import styles from "./Page.module.css";
import { hasSeenSplash, markSplashSeen } from "./lib/splash";

// Register once, client-side only (ScrollTrigger touches `window`).
if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
}

/** Pin length in viewport heights when handing off into MarketingFilm. */
const PIN_VIEWPORTS = 1.15;
/**
 * Extra pinned scroll (viewport heights) after the portal has filled. The film is pulled up by one
 * viewport (`#marketing` margin) so it slides over the held stage like a curtain, instead of the
 * stage scrolling away blank before the film arrives.
 */
const CURTAIN_VIEWPORTS = 1;
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Intro (M1) unlocks scroll at this time on the intro timeline (seconds). */
const UNLOCK_AT = 1.9;
/** Shortest time the splash stays up, so the wordmark fill reads even when assets are cached. */
const MIN_SPLASH_MS = 2600;
/** Never let a slow/failed font load hold the intro hostage. */
const FONT_TIMEOUT_MS = 4000;

const HERO_WORDS = "[data-hero-copy] [data-word]";

type HeroAssets = { hero: string; aeri: string };

const DISPLAY_WEIGHTS = [500, 600, 700, 800];
const BODY_WEIGHTS = [400, 600];

function firstFamily(root: HTMLElement, property: string): string | null {
  const value = getComputedStyle(root).getPropertyValue(property).trim();
  const first = value.split(",")[0]?.trim();
  return first ? first : null;
}

function loadFonts(root: HTMLElement): Promise<unknown> {
  const jobs: Promise<unknown>[] = [];
  const display = firstFamily(root, "--font-portal-display");
  const body = firstFamily(root, "--font-portal-body");
  if (display) for (const w of DISPLAY_WEIGHTS) jobs.push(document.fonts.load(`${w} 1em ${display}`));
  if (body) for (const w of BODY_WEIGHTS) jobs.push(document.fonts.load(`${w} 1em ${body}`));
  const settled = Promise.allSettled(jobs);
  const timeout = new Promise((resolve) => window.setTimeout(resolve, FONT_TIMEOUT_MS));
  return Promise.race([settled, timeout]);
}

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

function resetPortalState(state: PortalState) {
  Object.assign(state, createPortalState());
}

type PortalStoryPageProps = {
  /** Anchor id of the MarketingFilm continuum below the pin (required on `/`). */
  continuumId: string;
};

/**
 * GSAP portal opener for the single marketing home. White-wipes into `#continuumId`
 * (existing MarketingFilm). No separate Ready screen and no `/portal` route.
 */
export function PortalStoryPage({ continuumId }: PortalStoryPageProps) {
  const [portalState] = useState<PortalState>(createPortalState);
  const [theme] = useState<NavTheme>("light");
  const [active] = useState<NavActive>("idea");
  const [pastPortal, setPastPortal] = useState(false);
  const [portalDark, setPortalDark] = useState(false);
  const [assets, setAssets] = useState<HeroAssets | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  // Light text over the photo; indigo once the pale veil (or the film) sits behind the nav.
  const navTheme: NavTheme = pastPortal || portalDark ? "dark" : theme;

  // One shared header: homeChrome only flips Nav theme (light over portal, dark in film).
  useEffect(() => {
    writeHomeChrome("portal");
    const sync = () => {
      const filmOwns = readHomeChrome() === "film";
      setPastPortal(filmOwns);
    };
    sync();
    window.addEventListener("aegora:home-chrome", sync);
    const refresh = window.setTimeout(() => ScrollTrigger.refresh(), 80);
    return () => {
      window.removeEventListener("aegora:home-chrome", sync);
      window.clearTimeout(refresh);
      writeHomeChrome("portal");
    };
  }, [continuumId]);

  useEffect(() => {
    const html = document.documentElement;
    const previousRestoration = history.scrollRestoration;
    history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    html.dataset.portalLocked = "true";

    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest('a[href="#"]')) event.preventDefault();
    };
    document.addEventListener("click", onClick);

    return () => {
      document.removeEventListener("click", onClick);
      delete html.dataset.portalLocked;
      history.scrollRestoration = previousRestoration;
    };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const state = portalState;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Repeat visit in this tab session: skip the loader hold and the splash, go straight to the hero reveal.
    const seen = hasSeenSplash();
    let cancelled = false;
    let objectUrls: string[] = [];

    const counterEl = root.querySelector<HTMLElement>("[data-counter]");
    const counterWrap = root.querySelector<HTMLElement>("[data-counter-wrap]");
    const counter = { v: 0 };
    const writeCounter = () => {
      // A torn-down run (React Strict Mode mounts effects twice in dev) must not touch the shared DOM:
      // ctx.revert() resets its tweens and fires onUpdate with a reset `counter.v`, which wrote "NaN".
      if (cancelled || !counterEl) return;
      counterEl.textContent = String(Math.min(100, Math.round(counter.v)));
    };

    const unlock = () => {
      delete document.documentElement.dataset.portalLocked;
      ScrollTrigger.refresh();
    };

    const ctx = gsap.context(() => {
      if (reduced && counterWrap) gsap.set(counterWrap, { autoAlpha: 0 });
    }, root);

    const toCounter = reduced || seen
      ? null
      : ctx.add(() =>
          gsap.quickTo(counter, "v", { duration: 0.4, ease: "power1.out", onUpdate: writeCounter }),
        );
    // The splash holds for at least MIN_SPLASH_MS so the wordmark fill actually reads, even when
    // assets are cached. The counter shows the slower of real load progress and elapsed time, so it
    // climbs smoothly and never claims more than has really loaded.
    const t0 = performance.now();
    let best = 0;
    const onProgress = (progress: number) => {
      best = Math.max(best, progress);
    };
    const ramp = toCounter
      ? window.setInterval(() => {
          if (cancelled) return;
          const elapsed = Math.min(1, (performance.now() - t0) / MIN_SPLASH_MS);
          toCounter(Math.min(best, elapsed) * 90);
        }, 80)
      : 0;

    const play = () => {
      window.clearInterval(ramp);
      markSplashSeen();
      ctx.add(() => {
        const intro = '[data-intro]:not([data-intro="nav"])';
        const words = HERO_WORDS;
        if (reduced) {
          state.face = 1;
          gsap
            .timeline({ onComplete: unlock })
            .to(state, { scale: 1, duration: 0.4, ease: "power1.out" }, 0)
            .to("[data-preloader]", { autoAlpha: 0, duration: 0.4, ease: "power1.out" }, 0)
            .to(
              ['[data-intro="nav"]', intro, words],
              { opacity: 1, duration: 0.4, ease: "power1.out" },
              0,
            );
          return;
        }

        const blurIn = { opacity: 0, filter: "blur(12px)", y: 14 };
        const to = { opacity: 1, filter: "blur(0px)", y: 0, duration: 0.6, ease: "power2.out" };

        if (seen) {
          // Quick entrance: no splash, the hero resolves straight away (same motion language, ~1s).
          gsap.set("[data-preloader]", { autoAlpha: 0 });
          gsap
            .timeline({ defaults: { overwrite: "auto" } })
            .to(state, { scale: 1, duration: 0.8, ease: "power2.out" }, 0)
            .to(state, { face: 1, duration: 0.6, ease: "power2.inOut" }, 0.1)
            .fromTo('[data-intro="nav"]', blurIn, { ...to, clearProps: "filter,transform" }, 0)
            .fromTo('[data-intro="badge"]', blurIn, { ...to, clearProps: "filter,transform" }, 0.05)
            .fromTo(words, blurIn, { ...to, stagger: 0.05, clearProps: "filter,transform" }, 0.1)
            .fromTo('[data-intro="lead"]', blurIn, { ...to, clearProps: "filter,transform" }, 0.3)
            .fromTo('[data-intro="button"]', blurIn, { ...to, stagger: 0.08, clearProps: "filter,transform" }, 0.38)
            .fromTo('[data-intro="chips"]', blurIn, { ...to, clearProps: "filter,transform" }, 0.5)
            .fromTo('[data-intro="cue"]', { opacity: 0 }, { opacity: 1, duration: 0.6, ease: "power2.out" }, 0.7)
            .call(unlock, undefined, 0.9);
          return;
        }

        gsap
          .timeline({ defaults: { overwrite: "auto" } })
          .to(counter, { v: 100, duration: 0.5, ease: "power1.out", onUpdate: writeCounter }, 0)
          // Exit, in four beats: (1) the details clear and the letters lift away one by one,
          // (2) the horizon blooms into a band of light, (3) the sky parts through that light
          // (top panel up, bottom panel down), (4) the hero resolves underneath (below).
          .to("[data-preloader-meta]", { opacity: 0, duration: 0.2, ease: "power1.out" }, 0.25)
          .to(
            "[data-preloader-ch]",
            { yPercent: -115, duration: 0.4, ease: "power3.in", stagger: 0.03 },
            0.15,
          )
          // The ruler ticks fade first: the bloom stretches the line 9x tall, which would spike them.
          .to("[data-preloader-ticks]", { opacity: 0, duration: 0.15, ease: "power1.out" }, 0.15)
          .to(
            "[data-preloader-line]",
            { scaleY: 9, duration: 0.3, ease: "power3.in" },
            0.3,
          )
          .to("[data-preloader-line]", { opacity: 0, duration: 0.25, ease: "power1.out" }, 0.55)
          .to("[data-preloader-top]", { yPercent: -100, duration: 0.75, ease: "expo.inOut" }, 0.5)
          .to("[data-preloader-bottom]", { yPercent: 100, duration: 0.75, ease: "expo.inOut" }, 0.5)
          .set("[data-preloader]", { autoAlpha: 0 }, 1.3)
          .to(state, { scale: 1, duration: 1.0, ease: "power2.out" }, 0.35)
          .to(state, { face: 1, duration: 0.8, ease: "power2.inOut" }, 0.55)
          .to(
            state,
            {
              keyframes: [
                { flash: 0.9, duration: 0.08 },
                { flash: 0.2, duration: 0.07 },
                { flash: 1, duration: 0.1 },
                { flash: 0.35, duration: 0.08 },
                { flash: 0.8, duration: 0.1 },
                { flash: 0, duration: 0.45, ease: "power1.out" },
              ],
            },
            0.9,
          )
          .fromTo('[data-intro="nav"]', blurIn, { ...to, clearProps: "filter,transform" }, 0.7)
          .fromTo('[data-intro="badge"]', blurIn, { ...to, clearProps: "filter,transform" }, 0.78)
          .fromTo(words, blurIn, { ...to, stagger: 0.06, clearProps: "filter,transform" }, 0.85)
          .fromTo('[data-intro="lead"]', blurIn, { ...to, clearProps: "filter,transform" }, 1.05)
          .fromTo(
            '[data-intro="button"]',
            blurIn,
            { ...to, stagger: 0.1, clearProps: "filter,transform" },
            1.15,
          )
          .fromTo('[data-intro="chips"]', blurIn, { ...to, clearProps: "filter,transform" }, 1.3)          .fromTo('[data-intro="cue"]', { opacity: 0 }, { opacity: 1, duration: 0.8, ease: "power2.out" }, 1.6)
          .call(unlock, undefined, UNLOCK_AT);
      });
    };

    const fonts = loadFonts(root);

    // Fire-and-forget: warms the 3D AERI for the Ready scene. Deliberately not awaited and not
    // part of onProgress, so a slow model never delays the curtain.
    void prewarmAeri();

    loadImages([HERO_SRC, AERI_STILL_SRC], onProgress)
      .then(async (urls) => {
        if (cancelled) {
          urls.forEach((url) => URL.revokeObjectURL(url));
          return;
        }
        const ok = urls.length === 2;
        if (!ok) urls.forEach((url) => URL.revokeObjectURL(url));
        objectUrls = ok ? urls : [];
        await fonts;
        if (cancelled) return;
        setAssets(ok ? { hero: urls[0], aeri: urls[1] } : { hero: HERO_SRC, aeri: AERI_STILL_SRC });
        await nextFrame();
        await nextFrame();
        if (cancelled) return;
        const hold = reduced || seen ? 0 : MIN_SPLASH_MS - (performance.now() - t0);
        if (hold > 0) await new Promise((resolve) => setTimeout(resolve, hold));
        if (cancelled) return;
        play();
      })
      .catch((error: unknown) => {
        console.error("[portal-story] intro failed to start", error);
        if (cancelled) return;
        setAssets({ hero: HERO_SRC, aeri: AERI_STILL_SRC });
        state.scale = 1;
        state.face = 1;
        ctx.add(() => {
          gsap.set(root.querySelectorAll(`[data-intro], ${HERO_WORDS}`), { opacity: 1 });
          gsap.set("[data-preloader]", { autoAlpha: 0 });
        });
        unlock();
      });

    return () => {
      cancelled = true;
      window.clearInterval(ramp);
      ctx.revert();
      resetPortalState(state);
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
      objectUrls = [];
      setAssets(null);
    };
  }, [portalState]);

  // Pointer parallax: the photo box drifts a few px toward the cursor, so the scene has depth.
  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced) return;
    const state = portalState;
    const toX = gsap.quickTo(state, "px", { duration: 1.1, ease: "power3.out" });
    const toY = gsap.quickTo(state, "py", { duration: 1.1, ease: "power3.out" });
    const onMove = (event: PointerEvent) => {
      toX(event.clientX / window.innerWidth - 0.5);
      toY(event.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      state.px = 0;
      state.py = 0;
    };
  }, [portalState]);

  useEffect(() => {
    const root = rootRef.current;
    const mainEl = root?.querySelector<HTMLElement>("[data-portal-main]");
    if (!root || !mainEl) return;

    const state = portalState;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ctx = gsap.context(() => {
      const heroEl = root.querySelector<HTMLElement>("[data-hero-copy]");
      const veilEl = root.querySelector<HTMLElement>("[data-portal-veil]");
      if (!heroEl) return;

      const q = (sel: string) => root.querySelectorAll<HTMLElement>(sel);
      const rings = q("[data-ec-ring]");
      const backlight = q("[data-ec-backlight]");
      const aeris = q("[data-ec-aeri]");
      const dust = q("[data-ec-dust]");
      const line = q("[data-ec-line]");
      const glowEl = root.querySelector<HTMLElement>("[data-veil-glow]");
      const ease = (t: number) => 1 - Math.pow(1 - t, 3);

      // The veil is the film's own opal light: a fine iridescent ring ignites and Aeri rises into
      // it on a luminous stage. Pure function of scroll progress, so scrolling back reverses it.
      const veilScene = (p: number) => {
        const a = clamp01((p - 0.78) / 0.15);
        const b = clamp01((p - 0.84) / 0.12);
        gsap.set(rings, { opacity: ease(a), scale: 0.72 + 0.28 * ease(a) });
        gsap.set(backlight, { opacity: ease(a) });
        gsap.set(aeris, { opacity: ease(b), y: (1 - ease(b)) * 36, scale: 0.88 + 0.12 * ease(b) });
        gsap.set(dust, { opacity: ease(b) });
        gsap.set(line, { opacity: ease(b) });
        if (glowEl) gsap.set(glowEl, { opacity: a });
      };

      // Curtain hold (the film rising over the stage): the veil lets go instead of freezing. The
      // caption goes first, then Aeri and the ring drift up and dissolve, then the stage itself
      // thins out, so the film's own Aeri and light take over without a visible seam.
      const part = (c: number, from: number, to: number) => clamp01((c - from) / (to - from));
      const applyCurtain = (c: number) => {
        const textOut = 1 - ease(part(c, 0, 0.35));
        const aeriOut = 1 - ease(part(c, 0.2, 0.7));
        const ringOut = 1 - ease(part(c, 0.15, 0.65));
        gsap.set(line, { opacity: textOut });
        gsap.set(dust, { opacity: textOut });
        gsap.set(aeris, { opacity: aeriOut, y: -26 * ease(part(c, 0, 0.8)), scale: 1 + 0.1 * ease(part(c, 0, 0.8)) });
        gsap.set(rings, { opacity: ringOut, scale: 1 + 0.3 * ease(part(c, 0, 0.8)) });
        gsap.set(backlight, { opacity: 1 - ease(part(c, 0.3, 0.8)) });
        if (veilEl) gsap.set(veilEl, { autoAlpha: 1 - ease(part(c, 0.3, 0.8)) });
      };

      const apply = (p: number) => {
        if (reduced) {
          gsap.set(heroEl, { autoAlpha: reducedHeroOpacity(p) });
          if (veilEl) gsap.set(veilEl, { autoAlpha: reducedReadyOpacity(p) });
          // Static, already-open dial so the crossfade lands on something, not a blank.
          veilScene(0.93);
        } else {
          state.p = p;
          const hero = heroFrame(p);
          gsap.set(heroEl, { yPercent: hero.yPercent, autoAlpha: hero.opacity });
          if (veilEl) gsap.set(veilEl, { autoAlpha: readyOpacity(p) });
          veilScene(p);
        }
      };

      const proxy = { p: 0 };
      const curtain = { c: 0 };
      // Portal scrub over PIN_VIEWPORTS, then hold (pinned) while the film curtain rises over it.
      gsap
        .timeline({
          // Timeline-level so it also fires in the curtain hold and after large scroll jumps.
          onUpdate: () => setPortalDark(isNavDark(proxy.p)),
          scrollTrigger: {
            trigger: mainEl,
            start: "top top",
            end: () => `+=${window.innerHeight * (PIN_VIEWPORTS + CURTAIN_VIEWPORTS)}`,
            pin: true,
            scrub: reduced ? true : 0.6,
            invalidateOnRefresh: true,
          },
        })
        .to(proxy, { p: 1, duration: PIN_VIEWPORTS, ease: "none", onUpdate: () => apply(proxy.p) })
        .to(
          curtain,
          {
            c: 1,
            duration: CURTAIN_VIEWPORTS,
            ease: "none",
            onUpdate: () => {
              if (!reduced) applyCurtain(curtain.c);
            },
          },
        );
      apply(0);
      // Refresh BEFORE the curtain margin applies, then tell MarketingFilm to re-measure: it only
      // listens to scroll/resize, and would otherwise read the film's pre-spacer position and
      // take over the chrome (and show its fixed scene) while the portal is still at rest.
      ScrollTrigger.refresh();
      document.documentElement.dataset.portalPinned = "true";
      ScrollTrigger.refresh();
      window.dispatchEvent(new Event("resize"));
    }, root);

    return () => {
      ctx.revert();
      delete document.documentElement.dataset.portalPinned;
      state.p = 0;
    };
  }, [portalState]);

  return (
    <div
      ref={rootRef}
      className={`portalStory ${styles.root}`}
      data-past-portal={pastPortal ? "true" : undefined}
      data-into-landing="true"
    >
      <Nav theme={navTheme} active={active} />
      <div>
        <main className={styles.main} data-portal-main>
          <Preloader />
          <PortalProvider state={portalState}>
            {assets ? <PortalMedia heroUrl={assets.hero} aeriStillUrl={assets.aeri} /> : null}
            <HeroCopy />
            <PortalOver />
          </PortalProvider>
          <div className={styles.veil} data-portal-veil aria-hidden="true">
            <span className={styles.veilGlow} data-veil-glow />
            <Eclipse />
          </div>
        </main>
      </div>
      <Cursor />
    </div>
  );
}
