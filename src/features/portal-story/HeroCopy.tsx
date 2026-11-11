import Link from "next/link";
import { Words } from "./Words";
import { scrollHomeTo } from "./lib/pin";
import styles from "./HeroCopy.module.css";

/** Screen 1 copy. Sits between Portal Media (z1) and Portal Over (z3), at z2. */
export function HeroCopy() {
  return (
    <section className={styles.root} data-hero-copy aria-label="Aegora introduction">
      <div className={styles.stage}>
        <p className={`${styles.folio} ${styles.folioLeft}`} data-intro="badge" aria-hidden="true">
          Aegora · The policy gate
        </p>
        <p className={`${styles.folio} ${styles.folioRight}`} data-intro="badge" aria-hidden="true">
          Financial governance for AI agents
        </p>
        <div className={styles.left}>
          <p className={styles.badge} data-intro="badge">
            Governed agent spending
          </p>
          <h1 className={styles.title}>
            <Words text="Autonomy, without losing control." className={styles.word} />
          </h1>
        </div>

        <div className={styles.right}>
          <p className={styles.lead} data-intro="lead">
            Every payment an agent makes is checked against your policy before it settles. Allowed,
            sent to a person for review, or blocked — with the evidence kept.
          </p>
          <div className={styles.actions}>
            <a
              href="#playground"
              className={styles.primary}
              data-intro="button"
              onClick={(event) => {
                event.preventDefault();
                scrollHomeTo("playground");
              }}
            >
              <span>Try a payment request</span>
              <span className={styles.orb} aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              </span>
            </a>
            <Link href="/login" className={styles.secondary} data-intro="button">
              Open the console
            </Link>
          </div>
          <ul className={styles.chips} data-intro="chips" aria-label="Every request ends in one of three decisions">
            <li data-decision="allow">Allow</li>
            <li data-decision="review">Review</li>
            <li data-decision="block">Block</li>
          </ul>
        </div>

        <span className={styles.rule} aria-hidden="true" />
        <a
          href="#marketing"
          className={styles.cue}
          data-intro="cue"
          aria-label="Scroll to enter"
          onClick={(event) => {
            event.preventDefault();
            scrollHomeTo("marketing");
          }}
        >
          <span className={styles.cueLabel}>Scroll to enter</span>
          <span className={styles.cueLine} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
