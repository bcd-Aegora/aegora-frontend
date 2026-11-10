import styles from "./Preloader.module.css";

/**
 * Loading cover. Sits at the bottom of the main stack (Media paints over it as it scales in).
 * The intro timeline writes the 0-100 counter into `[data-counter]` and fades `[data-preloader]`.
 */
export function Preloader() {
  return (
    <div className={styles.root} data-preloader aria-hidden="true">
      <div className={styles.inner}>
        <span className={styles.label}>Aegora</span>
        <span className={styles.counter} data-counter-wrap>
          <span data-counter>0</span>
          <span className={styles.percent}>%</span>
        </span>
      </div>
    </div>
  );
}
