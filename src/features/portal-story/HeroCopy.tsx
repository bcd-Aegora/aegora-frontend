import Link from "next/link";
import { Words } from "./Words";
import styles from "./HeroCopy.module.css";

/** Screen 1 copy. Sits between Portal Media (z1) and Portal Over (z3), at z2. */
export function HeroCopy() {
  return (
    <section className={styles.root} data-hero-copy aria-label="Aegora introduction">
      <div className={styles.stage}>
        <div className={styles.left}>
          <p className={styles.badge} data-intro="badge">
            Policy-first agent spending
          </p>
          <h1 className={styles.title}>
            <Words text="Autonomy, without losing control." className={styles.word} />
          </h1>
        </div>

        <div className={styles.right}>
          <p className={styles.lead} data-intro="lead">
            Aegora is financial governance for AI agents. Set policy, run preflight, require humans
            when needed, and keep evidence — before anything settles.
          </p>
          <div className={styles.actions}>
            <Link href="/preflight" className={styles.primary} data-intro="button">
              <span>Explore the demo</span>
              <span className={styles.orb} aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              </span>
            </Link>
            <Link href="/login" className={styles.secondary} data-intro="button">
              Sign in
            </Link>
          </div>
          <ul className={styles.chips} data-intro="chips" aria-label="Every request ends in one of three decisions">
            <li data-decision="allow">Allow</li>
            <li data-decision="review">Review</li>
            <li data-decision="block">Block</li>
          </ul>
        </div>

        <a href="#marketing" className={styles.cue} data-intro="cue" aria-label="Scroll to enter">
          <span className={styles.cueLabel}>Scroll to enter</span>
          <span className={styles.cueLine} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
