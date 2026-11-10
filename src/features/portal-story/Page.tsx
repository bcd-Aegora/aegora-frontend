"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Cursor } from "./Cursor";
import { HeroCopy } from "./HeroCopy";
import { AERI_STILL_SRC, HERO_SRC } from "./lib/corners";
import { loadImages } from "./lib/loadImages";
import { heroFrame, readyOpacity, reducedHeroOpacity, reducedReadyOpacity } from "./lib/scroll";
import { readHomeChrome, writeHomeChrome } from "@/lib/homeChrome";
import { createPortalState, type PortalState } from "./lib/types";
import { Nav, type NavActive, type NavTheme } from "./Nav";
import { PortalMedia, PortalOver, PortalProvider } from "./Portal";
import { Preloader } from "./Preloader";
import "./styles/tokens.css";
import "./styles/global.css";
import styles from "./Page.module.css";

// Register once, client-side only (ScrollTrigger touches `window`).
if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
}

/** Pin length in viewport heights when handing off into MarketingFilm. */
const PIN_VIEWPORTS = 1.15;

/** Intro (M1) unlocks scroll at this time on the intro timeline (seconds). */
const UNLOCK_AT = 2.3;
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
  const [theme, setTheme] = useState<NavTheme>("light");
  const [active] = useState<NavActive>("idea");
  const [pastPortal, setPastPortal] = useState(false);
  const [assets, setAssets] = useState<HeroAssets | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  // One shared header: homeChrome only flips Nav theme (light over portal, dark in film).
  useEffect(() => {
    writeHomeChrome("portal");
    const sync = () => {
      const filmOwns = readHomeChrome() === "film";
      setPastPortal(filmOwns);
      setTheme(filmOwns ? "dark" : "light");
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
    let cancelled = false;
    let objectUrls: string[] = [];

    const counterEl = root.querySelector<HTMLElement>("[data-counter]");
    const counterWrap = root.querySelector<HTMLElement>("[data-counter-wrap]");
    const counter = { v: 0 };
    const writeCounter = () => {
      if (counterEl) counterEl.textContent = String(Math.min(100, Math.round(counter.v)));
    };

    const unlock = () => {
      delete document.documentElement.dataset.portalLocked;
      ScrollTrigger.refresh();
    };

    const ctx = gsap.context(() => {
      if (reduced && counterWrap) gsap.set(counterWrap, { autoAlpha: 0 });
    }, root);

    const toCounter = reduced
      ? null
      : ctx.add(() =>
          gsap.quickTo(counter, "v", { duration: 0.4, ease: "power1.out", onUpdate: writeCounter }),
        );
    let best = 0;
    const onProgress = (progress: number) => {
      if (cancelled || !toCounter) return;
      best = Math.max(best, progress);
      toCounter(best * 90);
    };

    const play = () => {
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

        gsap
          .timeline({ defaults: { overwrite: "auto" } })
          .to(counter, { v: 100, duration: 0.5, ease: "power1.out", onUpdate: writeCounter }, 0)
          .to("[data-preloader]", { autoAlpha: 0, duration: 0.5, ease: "power1.out" }, 1)
          .to(state, { scale: 1, duration: 1.3, ease: "power2.out" }, 0.5)
          .to(state, { face: 1, duration: 1, ease: "power2.inOut" }, 0.8)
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
            1.2,
          )
          .fromTo('[data-intro="nav"]', blurIn, { ...to, clearProps: "filter,transform" }, 1)
          .fromTo('[data-intro="badge"]', blurIn, { ...to, clearProps: "filter,transform" }, 1.1)
          .fromTo(words, blurIn, { ...to, stagger: 0.07, clearProps: "filter,transform" }, 1.2)
          .fromTo('[data-intro="lead"]', blurIn, { ...to, clearProps: "filter,transform" }, 1.45)
          .fromTo(
            '[data-intro="button"]',
            blurIn,
            { ...to, stagger: 0.1, clearProps: "filter,transform" },
            1.55,
          )
          .call(unlock, undefined, UNLOCK_AT);
      });
    };

    const fonts = loadFonts(root);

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
      ctx.revert();
      resetPortalState(state);
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
      objectUrls = [];
      setAssets(null);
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

      const apply = (p: number) => {
        if (reduced) {
          gsap.set(heroEl, { autoAlpha: reducedHeroOpacity(p) });
          if (veilEl) gsap.set(veilEl, { autoAlpha: reducedReadyOpacity(p) });
        } else {
          state.p = p;
          const hero = heroFrame(p);
          gsap.set(heroEl, { yPercent: hero.yPercent, autoAlpha: hero.opacity });
          if (veilEl) gsap.set(veilEl, { autoAlpha: readyOpacity(p) });
        }
      };

      const proxy = { p: 0 };
      gsap.to(proxy, {
        p: 1,
        ease: "none",
        onUpdate: () => apply(proxy.p),
        scrollTrigger: {
          trigger: mainEl,
          start: "top top",
          end: () => `+=${window.innerHeight * PIN_VIEWPORTS}`,
          pin: true,
          scrub: reduced ? true : 0.6,
          invalidateOnRefresh: true,
        },
      });
      apply(0);
    }, root);

    return () => {
      ctx.revert();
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
      <Nav theme={theme} active={active} />
      <div>
        <main className={styles.main} data-portal-main>
          <Preloader />
          <PortalProvider state={portalState}>
            {assets ? <PortalMedia heroUrl={assets.hero} aeriStillUrl={assets.aeri} /> : null}
            <HeroCopy />
            <PortalOver />
          </PortalProvider>
          <div className={styles.veil} data-portal-veil aria-hidden="true" />
        </main>
      </div>
      <Cursor />
    </div>
  );
}
