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
              Explore the demo
            </Link>
            <Link href="/login" className={styles.secondary} data-intro="button">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
