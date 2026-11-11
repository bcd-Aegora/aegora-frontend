"use client";

import { useEffect, useId, useRef } from "react";
import { SPLASH_GUARD_SCRIPT } from "./lib/splash";
import styles from "./Preloader.module.css";

/** Same three words as the hero's policy ring (request / policy / evidence), chosen by load progress. */
const STAGES = ["Request", "Policy", "Evidence"] as const;
const LETTERS = ["a", "e", "g", "o", "r", "a"] as const;

/**
 * Three hairline rings (request / policy / evidence, like the hero's policy ring) with a glowing node
 * orbiting each. Rendered once per panel, centred on the seam, so the circle is cut in half by the
 * horizon and splits open with the panels on exit. Both copies share one animation clock, so the
 * halves always line up.
 */
function Rings({ half }: { half: "top" | "bottom" }) {
  return (
    <svg className={`${styles.rings} ${half === "top" ? styles.ringsTop : styles.ringsBottom}`} viewBox="0 0 1000 1000" aria-hidden="true">
      {[
        { r: 330, cls: styles.orbitA, node: "var(--brand-periwinkle)", dash: "" },
        { r: 410, cls: styles.orbitB, node: "var(--brand-lilac)", dash: "2 8" },
        { r: 490, cls: styles.orbitC, node: "var(--brand-cyan)", dash: "" },
      ].map(({ r, cls, node, dash }) => (
        <g key={r} className={cls}>
          <circle cx="500" cy="500" r={r} fill="none" stroke="var(--brand-indigo)" strokeOpacity="0.16" strokeWidth="1" strokeDasharray={dash || undefined} vectorEffect="non-scaling-stroke" />
          <circle cx={500 + r} cy="500" r="7" fill={node} className={styles.node} />
        </g>
      ))}
    </svg>
  );
}

/**
 * Loading cover: a light-opal "horizon" in the Aegora design system (pearl, ice, indigo, lilac, cyan).
 * Two half-screen panels meet at a seam where a line of light draws outward from the centre as
 * loading advances, with an editorial wordmark (letters rising out of masks, lilac ribbon drawn last) standing on it.
 * When loading finishes the intro timeline (Page.tsx) flares the line, then slides the top panel up
 * (carrying the lockup) and the bottom panel down, so the hero is revealed through the very horizon
 * the loader drew.
 *
 * The cover sits above the hero layers (but below the nav, which lives outside the stage).
 * The timeline writes the 0-100 counter into `[data-counter]` and drives the exit through the
 * `data-preloader-*` hooks below. We only *observe* the counter text and mirror it into
 * `--progress` (line) and `data-stage` (status word), so the timeline stays the single source of truth.
 */
export function Preloader() {
  const root = useRef<HTMLDivElement>(null);
  const ribbonId = useId().replace(/:/g, "");

  useEffect(() => {
    const rootEl = root.current;
    const counter = rootEl?.querySelector("[data-counter]");
    if (!rootEl || !counter) return;

    const sync = () => {
      const n = Math.min(100, Math.max(0, parseFloat(counter.textContent ?? "0") || 0));
      rootEl.style.setProperty("--progress", String(n / 100));
      rootEl.dataset.stage = String(Math.min(STAGES.length - 1, Math.floor((n / 100) * STAGES.length)));
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(counter, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={root} className={styles.root} data-preloader data-stage="0" aria-hidden="true">
      {/* Marks <html> before first paint on a repeat visit, so CSS can hide the splash with no flash. */}
      <script dangerouslySetInnerHTML={{ __html: SPLASH_GUARD_SCRIPT }} suppressHydrationWarning />
      <div className={`${styles.panel} ${styles.top}`} data-preloader-top>
        <Rings half="top" />
        {/* Rides the top panel up on exit (no separate fade), so the lockup lifts away with the sky. */}
        <div className={styles.lockup}>
          <p className={styles.word} aria-hidden="true">
            <span className={styles.sweep} />
            {LETTERS.map((ch, i) => (
              <span key={i} className={styles.mask}>
                <span className={styles.ch} data-preloader-ch style={{ "--i": i } as React.CSSProperties}>
                  {ch}
                  {ch === "r" && i === 4 ? (
                    <svg className={styles.ribbon} viewBox="0 0 24 30" aria-hidden="true">
                      <path d="M2 28C5 15 10 3 23 4L19 12C12 10 9 20 7 28Z" fill={`url(#${ribbonId})`} />
                      <defs>
                        <linearGradient id={ribbonId} x1="2" y1="28" x2="23" y2="4" gradientUnits="userSpaceOnUse">
                          <stop stopColor="var(--brand-periwinkle)" />
                          <stop offset=".55" stopColor="var(--brand-lilac)" />
                          <stop offset="1" stopColor="var(--brand-lilac)" />
                        </linearGradient>
                      </defs>
                    </svg>
                  ) : null}
                </span>
              </span>
            ))}
          </p>
        </div>
      </div>

      <div className={`${styles.panel} ${styles.bottom}`} data-preloader-bottom>
        <Rings half="bottom" />
        <span className={styles.stages} data-preloader-meta>
          {STAGES.map((stage, i) => (
            <span key={stage} className={styles.stage} data-i={i}>
              <span className={styles.num}>{String(i + 1).padStart(2, "0")}</span>
              {stage}
            </span>
          ))}
        </span>

        <span className={styles.counter} data-counter-wrap data-preloader-meta>
          <span data-counter>0</span>
          <span className={styles.percent}>%</span>
        </span>
      </div>

      {/* The horizon. The outer wrapper is the timeline's (flare + fade); the inner one is CSS progress. */}
      <div className={styles.line} data-preloader-line>
        <span className={styles.track} />
        <span className={styles.ticks} data-preloader-ticks />
        <span className={styles.lineFill} />
      </div>
    </div>
  );
}
