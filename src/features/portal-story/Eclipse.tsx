import styles from "./Eclipse.module.css";

/**
 * The veil's centrepiece (decorative; the parent is aria-hidden). A luminous ring with Aeri lit
 * from behind, on the hero's own night atmosphere. `Page` scrubs the [data-ec-*] parts from scroll
 * progress, so this needs no state and adds no second WebGL context.
 */

/** Fixed positions (no Math.random) so server and client markup match. x/y in %, size in px. */
const DUST = [
  { x: 14, y: 30, s: 3, d: 0 },
  { x: 24, y: 68, s: 2, d: 1.4 },
  { x: 33, y: 18, s: 2, d: 2.6 },
  { x: 41, y: 82, s: 3, d: 0.8 },
  { x: 58, y: 14, s: 2, d: 3.2 },
  { x: 66, y: 76, s: 3, d: 1.9 },
  { x: 77, y: 26, s: 2, d: 0.4 },
  { x: 86, y: 62, s: 3, d: 2.2 },
  { x: 9, y: 54, s: 2, d: 3.6 },
  { x: 91, y: 40, s: 2, d: 1.1 },
];

export function Eclipse() {
  return (
    <div className={styles.stage} data-ec>
      <span className={styles.backlight} data-ec-backlight />
      <span className={styles.bloom} data-ec-ring />
      <span className={styles.ring} data-ec-ring>
        <span className={styles.edge} />
      </span>
      <span className={styles.dust} data-ec-dust>
        {DUST.map((m, i) => (
          <i key={i} style={{ left: `${m.x}%`, top: `${m.y}%`, width: m.s, height: m.s, animationDelay: `${m.d}s` }} />
        ))}
      </span>
      <span className={styles.floor} data-ec-aeri />
      <span className={styles.aeri} data-ec-aeri>
        {/* Static night-lit still (aeri-still-night.png): the veil adds no second WebGL context. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/aeri/aeri-still-night.png" alt="" draggable={false} />
      </span>
      <span className={styles.line} data-ec-line>
        Every spend, governed.
      </span>
    </div>
  );
}
