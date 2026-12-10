"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { BrandWordmark } from "@/components/brand/BrandWordmark";
import { AeriMascot } from "@/components/aeri/AeriMascot";
import type { AeriMood } from "@/components/aeri/types";
import { filmOwnsChrome, writeHomeChrome } from "@/lib/homeChrome";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { scrollHomeTo } from "@/features/portal-story/lib/pin";
import { CHAPTERS } from "./chapters";
import { ClosingInvitation } from "./ClosingInvitation";
import { useHoverMotion } from "./useHoverMotion";
import { useScrollReveal } from "./useScrollReveal";
import { useMarketingMotion } from "./useMarketingMotion";
import { DeveloperIntegration } from "./DeveloperIntegration";
import { GovernanceDemo } from "./GovernanceDemo";
import { ProductPreview } from "./ProductPreview";
import { MiniAeri } from "./MiniAeri";

const subscribe = () => () => {};
/** How playful AERI is while idle: scales how often random idle behaviors play (0 = off). */
const IDLE_LIFE = 1.5;
const EMOTIONS: { mood: AeriMood; name: string; detail: string }[] = [
  { mood: "idle", name: "Listening", detail: "Ready for a request. Nothing authorized yet." },
  { mood: "happy", name: "Happy · Allow", detail: "Checks pass. This is permission to proceed — not proof of payment." },
  { mood: "calm", name: "Calm · Review", detail: "Pause. A person must decide before payment can continue." },
  { mood: "shut", name: "Firm · Block", detail: "A boundary holds. The request stops. No payment." },
];
const questions = [
  [
    "What does Aegora do?",
    "It checks an agent payment against your policy before settlement. Result: Allow, Review, or Block.",
  ],
  [
    "What is AERI?",
    "A visual guide. Its look explains the moment; the policy still decides the outcome.",
  ],
  [
    "Does this demo move money?",
    "No. Everything here is illustrative. No live payment is started.",
  ],
  [
    "What happens in Review?",
    "A person must decide first. Waiting is not permission to pay.",
  ],
];

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function PrimaryCta({ href, children }: { href: string; children: ReactNode }) {
  const hash = href.startsWith("#") ? href.slice(1) : null;
  return (
    <a
      href={href}
      className="primary"
      onClick={
        hash
          ? (event) => {
              event.preventDefault();
              scrollHomeTo(hash);
            }
          : undefined
      }
    >
      <span>{children}</span>
      <span className="primary-orb" aria-hidden="true">
        <Arrow />
      </span>
    </a>
  );
}

type MarketingFilmProps = {
  /** When true, this film sits under the GSAP portal opener: keep chrome/scroll ownership with the portal; still open on the Aegora hero. */
  afterPortal?: boolean;
};

export function MarketingFilm({ afterPortal = false }: MarketingFilmProps) {
  const filmRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const afterRef = useRef<HTMLDivElement>(null);
  const [late, setLate] = useState(false);
  const [atFooter, setAtFooter] = useState(false);
  const mascotRef = useRef<HTMLButtonElement>(null);
  const progressBarRef = useRef<HTMLSpanElement>(null);
  const reduced = usePrefersReducedMotion();
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const [paused, setPaused] = useState(false);
  const [activeChapter, setActiveChapter] = useState(0);
  const [override, setOverride] = useState<AeriMood | null>(null);
  const [hot, setHot] = useState(false);
  const [pulse, setPulse] = useState(false);
  const [renderer, setRenderer] = useState<"layered" | "three" | "unavailable">("layered");
  /** Under the portal opener, keep film layers non-fixed until this continuum enters view — otherwise they cover the GSAP portal. */
  const [filmInView, setFilmInView] = useState(!afterPortal);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  // A reload should open on the hero, not wherever the visitor had scrolled to in the film.
  // A #hash link still wins, so in-page anchors keep working.
  // When embedded under the portal opener, the portal owns restoration / initial scroll.
  useEffect(() => {
    if (afterPortal) return;
    if (!("scrollRestoration" in history)) return;
    const previous = history.scrollRestoration;
    history.scrollRestoration = "manual";
    if (!window.location.hash) window.scrollTo(0, 0);
    return () => {
      history.scrollRestoration = previous;
    };
  }, [afterPortal]);

  // Past the film: hide the floating AERI panel so it never sits on top of later sections.

  useEffect(() => {
    const el = afterRef.current;
    if (!el) return;

    let frame = 0;
    let previous: boolean | undefined;

    const sync = () => {
      frame = 0;
      const next = el.getBoundingClientRect().top < window.innerHeight * 0.6;

      if (next !== previous) {
        previous = next;
        setLate(next);
      }
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(sync);
    };

    const observer = new IntersectionObserver(schedule);
    observer.observe(el);

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);

    sync();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);


  // At the footer the small AERI guide is enough: hide the big floating one so there is only one.
  useEffect(() => {
    const el = document.querySelector("footer.footer");
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setAtFooter(entry.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Combined home: one shared handoff with the portal nav (see `@/lib/homeChrome`).
  useEffect(() => {
    if (!afterPortal) return;
    const el = filmRef.current;
    if (!el) return;

    const sync = () => {
      const owns = filmOwnsChrome(el.getBoundingClientRect().top);
      setFilmInView(owns);
      writeHomeChrome(owns ? "film" : "portal");
    };

    sync();
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    return () => {
      window.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
      writeHomeChrome("portal");
    };
  }, [afterPortal]);

  const changed = useCallback((i: number) => {
    setActiveChapter(i);
    setOverride(null);
  }, []);

  const enhanced = hydrated && !reduced && filmInView;
  const { inputRef, pointerRef } = useMarketingMotion({
    trackRef,
    mascotRef,
    progressBarRef,
    enabled: enhanced,
    paused,
    onChapter: changed,
  });
  useHoverMotion(filmRef, enhanced && !paused);
  useScrollReveal(filmRef, hydrated && !reduced);
  const chapter = CHAPTERS[activeChapter] ?? CHAPTERS[0];
  const mood = override ?? chapter.mood;
  // Always include the Aegora hero (chapter 0) — afterPortal only changes chrome/scroll ownership.
  const chapters = CHAPTERS.map((item, i) => ({ item, i }));

  const hello = () => {
    setOverride(mood === "happy" ? "idle" : "happy");
    setPulse(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setPulse(false), 900);
  };

  return (
    <main
      ref={filmRef}
      className="film"
      data-enhanced={enhanced}
      data-after-portal={afterPortal || undefined}
      data-paused={paused}
      data-copy-right={false}
      data-dark={enhanced && Boolean(chapter.light)}
      data-late={late || atFooter}
      onPointerMove={(e) => {
        if (
          !paused &&
          !reduced &&
          e.pointerType === "mouse" &&
          !(e.target as HTMLElement).closest("button")
        ) {
          pointerRef.current = {
            x: (e.clientX / window.innerWidth - 0.5) * 0.65,
            y: (e.clientY / window.innerHeight - 0.5) * 0.65,
          };
        }
      }}
    >
      <a href="#story" className="skip">
        Skip to the story
      </a>
      {!afterPortal ? (
        <header className="header" data-chrome="active">
          <a href="#intro" aria-label="Aegora home" className="wordmark">
            <BrandWordmark />
          </a>
          <nav className="nav" aria-label="Main navigation">
            <a href="#story">The idea</a>
            <a href="#playground">Try a request</a>
            <a href="#product">Console</a>
            <a href="#questions">Questions</a>
          </nav>
          <div className="header-actions">
            <Link className="header-demo" href="/preflight">
              Guided demo
            </Link>
            <Link className="signin" href="/login">
              Sign in <Arrow />
            </Link>
          </div>
        </header>
      ) : null}
      <div
        className="scene"
        style={{ backgroundColor: enhanced ? chapter.sky : undefined }}
        aria-hidden="true"
      >
        <div className="scene-horizon" />
        <div className="scene-duneFar" />
        <div className="scene-dune" />
        <div className="scene-water" />
        {/* One refined horizon: a fine line of light that draws as the film scrolls, a pool of Aeri's
            glow on it and a soft reflective floor beneath. Decorative only. */}
        <div className="film-horizon">
          <span className="film-horizon-floor" />
          <span className="film-horizon-pool" />
          <span className="film-horizon-line" />
          <span className="film-horizon-spark" />
        </div>
        {/* Hero stage: a halo and a column of light behind AERI. */}
        <div className="film-stage">
          <span className="film-stage-beam" />
          <span className="film-stage-halo" />


        </div>
        <div className="scene-ring film-ring" />
        <div className="scene-aurora film-aurora" />
        <span className="scene-word film-word">aeri</span>
        <span className="scene-pearl film-pearlOne" data-drift="a" />
        <span className="scene-pearl film-pearlTwo" data-drift="b" />
        <span className="scene-pearl scene-pearl--opal film-pearlThree" data-drift="a" />
        <span className="scene-spark" />
      </div>
      <div className="actorLayer" data-mood={mood} data-pulse={pulse || undefined}>
        <button
          ref={mascotRef}
          className="mascot"
          type="button"
          aria-label="Say hello to AERI"
          data-hint={activeChapter === 0 ? "true" : undefined}
          disabled={!hydrated}
          onClick={hello}
          onFocus={() => setHot(true)}
          onBlur={() => setHot(false)}
          onPointerMove={(e) => {
            if (paused || reduced || e.pointerType !== "mouse") return;
            const r = e.currentTarget.getBoundingClientRect();
            pointerRef.current = {
              x: Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)),
              y: Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1)),
            };
            setHot(true);
          }}
          onPointerLeave={() => {
            pointerRef.current = { x: 0, y: 0 };
            setHot(false);
          }}
        >
          <span className="mascotAura" aria-hidden="true" />

          <AeriMascot
            artworkSrc="/aeri/aeri-still-idle.png"
            renderMode="auto"
            mood={mood}
            hot={hot}
            pulse={pulse}
            motion={inputRef}
            paused={paused || reduced || !filmInView || late || atFooter}
            idleLife={enhanced && !paused ? IDLE_LIFE : 0}
            onRendererChange={setRenderer}
          />
          {activeChapter === 0 ? (
            <span className="mascotHint" aria-hidden="true">
              Tap to say hello
            </span>
          ) : null}
        </button>
      </div>
      <div ref={trackRef} className="track">
        {chapters.map(({ item, i }) => (
          <section
            key={item.title}
            id={i === 0 ? "intro" : i === 1 ? "story" : i === 3 ? "decisions" : `chapter-${i}`}
            data-chapter={i}
            className={`chapter${item.light ? " light" : ""}`}
            aria-labelledby={`title-${i}`}
          >
            <div className={`copy${i > 0 ? " copy-panel" : ""}`}>
              {item.kicker ? <p className="eyebrow">{item.kicker}</p> : null}
              {i === 0 ? (
                <>
                  <p className="heroBrand" aria-hidden="true">
                    Aegora
                  </p>
                  <h1 id={`title-${i}`}>{item.title}</h1>
                </>
              ) : (
                <h2 id={`title-${i}`}>{item.title}</h2>
              )}
              {item.sub ? <p className="sub">{item.sub}</p> : null}
              {i === 0 ? (
                <>
                  <p className="heroSignature">
                    Tap AERI, then try a simulated payment request below.
                  </p>
                  <div className="actions">
                    <PrimaryCta href="#playground">Try a payment request</PrimaryCta>
                    <Link href="/login" className="secondary">
                      Open the console
                    </Link>
                  </div>
                  <p className="heroTrust">Demo only · Test network · No funds move</p>
                  <a className="scrollLink heroScroll" href="#story">
                    Scroll the story <span aria-hidden="true">↓</span>
                  </a>
                </>
              ) : null}
              {item.rows ? (
                <dl className="rows">
                  {item.rows.map((row) => (
                    <div key={row.label}>
                      <dt>{row.label}</dt>
                      <dd>{row.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
              {i === 1 ? (
                <p className="statement">
                  The agent asks.
                  <br />
                  Policy sets the boundaries.
                </p>
              ) : null}
              {i === 2 ? (
                <div className="emotion-studio">
                  <div className="emotion-options" role="group" aria-label="Explore AERI expressions">
                    {EMOTIONS.map((emotion) => (
                      <button
                        type="button"
                        key={emotion.mood}
                        aria-pressed={mood === emotion.mood}
                        onClick={() => {
                          setOverride(emotion.mood);
                          setPulse(true);
                          if (timer.current) clearTimeout(timer.current);
                          timer.current = setTimeout(() => setPulse(false), 600);
                        }}
                      >
                        <span className={`emotion-dot emotion-dot-${emotion.mood}`} aria-hidden="true" />
                        <span>
                          <strong>{emotion.name}</strong>
                        </span>
                      </button>
                    ))}
                  </div>
                  <p className="emotion-caption" aria-live="polite">
                    {EMOTIONS.find((emotion) => emotion.mood === mood)?.detail}
                  </p>
                  {renderer !== "three" ? (
                    <p className="emotion-fallback">
                      Artwork mode is active. Descriptions still work; animated faces need 3D support.
                    </p>
                  ) : null}
                  <div className="emotion-next-step">
                    <div className="emotion-next-actions">
                      <PrimaryCta href="#playground">Try a payment request</PrimaryCta>
                      <Link href="/login" className="emotion-workspace-link">
                        Open the console <Arrow />
                      </Link>
                    </div>
                    <p>Next: pick an example and watch Allow · Review · Block.</p>
                  </div>
                </div>
              ) : null}
            </div>
          </section>
        ))}
      </div>
      <div className="film-after relative z-10">
      <div ref={afterRef} aria-hidden="true" className="pointer-events-none absolute top-0 h-px w-full" />
      <div className="film-after-sky" aria-hidden="true">
        <span className="film-after-bridge" />
        <span className="film-after-aurora" />
        <span className="film-after-beam film-after-beam--a" />
        <span className="film-after-beam film-after-beam--b" />
        <span className="film-after-glow film-after-glow--cyan" />
        <span className="film-after-glow film-after-glow--lilac" />
        <span className="film-after-glow film-after-glow--pearl" />
        <span className="film-after-glow film-after-glow--mint" />
        <span className="film-after-ring film-after-ring--wide" />
        <span className="film-after-ring film-after-ring--tight" />
        <span className="scene-pearl film-after-pearl film-after-pearl--lg" data-drift="a" />
        <span className="scene-pearl film-after-pearl film-after-pearl--md" data-drift="b" />
        <span className="scene-pearl scene-pearl--opal film-after-pearl film-after-pearl--sm" data-drift="a" />
        <span className="film-after-word">aeri</span>
        <span className="film-after-dune film-after-dune--far" />
        <span className="film-after-dune film-after-dune--near" />
        <span className="film-after-veil" />
        <span className="film-after-grain" />
      </div>
      <div className="landing">
        <GovernanceDemo />
        <ProductPreview />
        <DeveloperIntegration />
      </div>
      <section id="questions" className="questions" aria-labelledby="questions-title">
        <div className="questions-copy">
          <p className="landing-eyebrow">04 · FAQ</p>
          <h2 id="questions-title">
            Quick answers.
            <br />
            <span>Then start.</span>
          </h2>
          <p>Short answers before you try a request or open the console demo.</p>
          <Link href="/preflight" className="primary">
            <span>Explore the guided demo</span>
            <span className="primary-orb" aria-hidden="true">
              <Arrow />
            </span>
          </Link>
        </div>
        <div className="answers">
          {questions.map(([q, a]) => (
            <details key={q}>
              <summary>
                <span>{q}</span>
                <span className="answers-mark" aria-hidden="true" />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
      <ClosingInvitation />
      </div>
      <div className="progress" aria-hidden="true">
        <span ref={progressBarRef} />
      </div>
      <MiniAeri visible={late || atFooter} />
      <footer className="footer">
        <div className="footer-brand">
          <a href="#intro" aria-label="Aegora home">
            <BrandWordmark />
          </a>
          <p>Autonomy, without losing control.</p>
          <ul className="footer-badges" aria-label="Demo status">
            <li>Demo only</li>
            <li>Test network</li>
            <li>No funds move</li>
          </ul>
        </div>
        <nav className="footer-nav" aria-label="Footer">
          <div>
            <span>Explore</span>
            <a href="#story">The idea</a>
            <a href="#playground">Try a request</a>
            <a href="#product">Console</a>
            <a href="#questions">Questions</a>
          </div>
          <div>
            <span>Start</span>
            <Link href="/preflight">Guided demo</Link>
            <Link href="/signup">Create workspace</Link>
            <Link href="/login">Sign in</Link>
          </div>
        </nav>
        <div className="footer-meta">
          <span className="footer-status">
            <i aria-hidden="true" />
            Illustrative demo · No live transactions
          </span>
          <span className="footer-copy">© {new Date().getFullYear()} Aegora</span>
          <a className="footer-top" href="#intro">
            Back to top <span aria-hidden="true">↑</span>
          </a>
          <button
            type="button"
            className="motionToggle"
            disabled={!hydrated || reduced}
            aria-pressed={paused || reduced}
            onClick={() => setPaused((v) => !v)}
          >
            {paused || reduced ? "Motion off" : "Pause motion"}
          </button>
        </div>
      </footer>
    </main>
  );
}
