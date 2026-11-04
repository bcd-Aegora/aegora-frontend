"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { BrandWordmark } from "@/components/brand/BrandWordmark";
import { AeriMascot } from "@/components/aeri/AeriMascot";
import { AERI_LABELS, type AeriMood } from "@/components/aeri/types";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { CHAPTERS } from "./chapters";
import { EvidenceBento, FinalCta, Statement } from "./LandingSections";
import { useMarketingMotion } from "./useMarketingMotion";

const subscribe = () => () => {};
const questions = [
  [
    "What does Aegora do?",
    "Aegora evaluates an agent payment request against its pinned policy before settlement can proceed. The result can be Allow, Review, or Block.",
  ],
  [
    "What is AERI?",
    "AERI is your visual guide to decisions. Its expression and ribbon color explain the state; the policy determines the actual outcome.",
  ],
  [
    "Does this demonstration move money?",
    "No. These requests and decisions are illustrative. The playground does not initiate a transaction.",
  ],
  [
    "What happens during review?",
    "A reviewer must decide before payment can proceed. Awaiting review is not permission to settle.",
  ],
];

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function MarketingFilm() {
  const trackRef = useRef<HTMLDivElement>(null);
  const afterRef = useRef<HTMLDivElement>(null);
  const [late, setLate] = useState(false);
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
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  // Past the film: hide the floating AERI panel so it never sits on top of later sections.
  useEffect(() => {
    const el = afterRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setLate(entry.boundingClientRect.top < window.innerHeight * 0.6), {
      threshold: [0, 0.01, 1],
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const changed = useCallback((i: number) => {
    setActiveChapter(i);
    setOverride(null);
  }, []);

  const enhanced = hydrated && !reduced;
  const { inputRef, pointerRef } = useMarketingMotion({
    trackRef,
    mascotRef,
    progressBarRef,
    enabled: enhanced,
    paused,
    onChapter: changed,
  });
  const chapter = CHAPTERS[activeChapter];
  const mood = override ?? chapter.mood;

  const hello = () => {
    setOverride(mood === "happy" ? "idle" : "happy");
    setPulse(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setPulse(false), 900);
  };

  return (
    <main
      className="film"
      data-enhanced={enhanced}
      data-paused={paused}
      data-copy-right={[1, 4, 6].includes(activeChapter) && !paused}
      data-dark={false}
      data-late={late}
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
      <header className="header">
        <a href="#intro" aria-label="Aegora home" className="wordmark">
          <BrandWordmark />
        </a>
        <nav className="nav" aria-label="Main navigation">
          <a href="#story">The idea</a>
          <a href="#decisions">How it works</a>
          <a href="#questions">Questions</a>
        </nav>
        <Link className="signin" href="/login">
          Sign in <Arrow />
        </Link>
      </header>
      <div
        className="scene"
        style={{ backgroundColor: enhanced ? chapter.sky : undefined }}
        aria-hidden="true"
      >
        <div className="scene-horizon" />
        <div className="scene-duneFar" />
        <div className="scene-dune" />
        <div className="scene-water" />
        <div className="scene-ring film-ring" />
        <div className="scene-aurora film-aurora" />
        <span className="scene-word film-word">aeri</span>
        <span className="scene-pearl film-pearlOne" data-drift="a" />
        <span className="scene-pearl film-pearlTwo" data-drift="b" />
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
            renderMode="three"
            mood={mood}
            hot={hot}
            pulse={pulse}
            motion={inputRef}
            paused={paused || reduced}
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
        {CHAPTERS.map((item, i) => (
          <section
            key={item.title}
            id={i === 0 ? "intro" : i === 1 ? "story" : i === 3 ? "decisions" : `chapter-${i}`}
            data-chapter={i}
            className="chapter"
            aria-labelledby={`title-${i}`}
          >
            <div className="copy">
              {i === 0 ? (
                <>
                  <p className="heroBrand" aria-hidden="true">
                    Aegora
                  </p>
                  <h1 id={`title-${i}`}>{item.title}</h1>
                </>
              ) : (
                <>
                  {item.kicker && (i === 3 || i === 6) ? <p className="eyebrow">{item.kicker}</p> : null}
                  <h2 id={`title-${i}`}>{item.title}</h2>
                </>
              )}
              {item.sub ? <p className="sub">{item.sub}</p> : null}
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
              {i === 0 ? (
                <>
                  <div className="actions">
                    <Link href="/signup" className="primary">
                      Create workspace <Arrow />
                    </Link>
                    <a className="secondary" href="#decisions">
                      Watch AERI decide
                    </a>
                  </div>
                </>
              ) : null}
              {i === 1 ? (
                <p className="statement">
                  The agent asks.
                  <br />
                  Policy sets the boundaries.
                </p>
              ) : null}
              {i >= 3 && i <= 5 ? (
                <>
                  <div className="decisionReceipt">
                    <span>Illustrative request</span>
                    <strong>ResearchBot / API provider</strong>
                    <dl>
                      <div>
                        <dt>Amount</dt>
                        <dd>25 USDC / Test network</dd>
                      </div>
                      <div>
                        <dt>Outcome</dt>
                        <dd>
                          {i === 3
                            ? "Matches the sample policy"
                            : i === 4
                              ? "Waiting for human approval"
                              : "Settlement blocked"}
                        </dd>
                      </div>
                    </dl>
                  </div>
                  <p className="demoLabel">Illustrative decision / No funds move</p>
                </>
              ) : null}
              {i === CHAPTERS.length - 1 ? (
                <Link href="/signup" className="primary">
                  Create workspace <Arrow />
                </Link>
              ) : null}
            </div>
          </section>
        ))}
      </div>
      <div ref={afterRef} className="relative z-10 bg-[#f1f4ff]">
      <EvidenceBento />
      <Statement />
      <section id="questions" className="questions" aria-labelledby="questions-title">
        <div>
          <h2 id="questions-title">
            A little clarity.
            <br />
            Before you begin.
          </h2>
          <p>Understand the boundaries behind every decision.</p>
          <Link href="/signup" className="primary">
            Create workspace <Arrow />
          </Link>
        </div>
        <div className="answers">
          {questions.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
      <FinalCta />
      </div>
      <aside className="controls" aria-label="AERI playground">
        <div className="controlHeading">
          <span className="statusDot" />
          <strong>AERI, your little guardian</strong>
          <span className="liveLabel">Interactive demo</span>
        </div>
        <div className="expressions" role="group" aria-label="Preview a decision">
          {(
            [
              ["happy", "Allow"],
              ["calm", "Review"],
              ["shut", "Block"],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              type="button"
              disabled={!hydrated}
              data-mood={v}
              aria-pressed={mood === v}
              onClick={() => setOverride(v)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="preferences">
          <span>Hover or tap to say hello.</span>
          <button
            disabled={!hydrated || reduced}
            aria-pressed={paused || reduced}
            onClick={() => setPaused((v) => !v)}
          >
            {paused || reduced ? "Motion off" : "Motion on"}
          </button>
        </div>
        <p className="controlNote" aria-live="polite">
          {renderer === "unavailable"
            ? "3D unavailable. Showing a static character."
            : reduced
              ? "Reduced motion enabled"
              : override
                ? AERI_LABELS[mood]
                : "Try a decision to see AERI react."}
        </p>
      </aside>
      <div className="progress" aria-hidden="true">
        <span ref={progressBarRef} />
      </div>
      <footer className="footer">
        <a href="#intro" aria-label="Aegora home">
          <BrandWordmark />
        </a>
        <p>Autonomy, without losing control.</p>
        <span>Illustrative demo / No live transactions</span>
      </footer>
    </main>
  );
}
