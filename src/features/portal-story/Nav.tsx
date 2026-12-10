import Link from "next/link";
import { BrandWordmark } from "@/components/brand/BrandWordmark";
import { scrollHomeTo } from "./lib/pin";
import styles from "./Nav.module.css";

export type NavTheme = "light" | "dark";
export type NavActive = "idea" | "playground" | "product" | "questions";

type NavProps = {
  theme: NavTheme;
  active?: NavActive;
};

const CENTER_LINKS: { id: NavActive; label: string; href: string }[] = [
  { id: "idea", label: "The idea", href: "#story" },
  { id: "playground", label: "Try a request", href: "#playground" },
  { id: "product", label: "Console", href: "#product" },
  { id: "questions", label: "Questions", href: "#questions" },
];

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={styles.arrow}>
      <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

/**
 * Single home chrome for `/`: floating glass pill that persists from the portal
 * opener through MarketingFilm (theme flips; the bar itself does not swap).
 */
export function Nav({ theme, active = "idea" }: NavProps) {
  return (
    <header className={styles.header} data-nav data-theme={theme} data-intro="nav" aria-label="Primary">
      <Link href="/" className={styles.wordmark} aria-label="Aegora home">
        <BrandWordmark tone={theme === "light" ? "light" : "dark"} />
      </Link>

      <nav className={styles.links} aria-label="Main navigation">
        {CENTER_LINKS.map((link) => (
          <a
            key={link.id}
            href={link.href}
            className={styles.link}
            data-nav-link={link.id}
            data-active={link.id === active ? "true" : "false"}
            aria-current={link.id === active ? "page" : undefined}
            onClick={(event) => {
              event.preventDefault();
              scrollHomeTo(link.href.replace(/^#/, ""));
            }}
          >
            {link.label}
          </a>
        ))}
      </nav>

      <div className={styles.actions}>
        <Link href="/developers" className={styles.demo}>
          Try a payment
        </Link>
        <Link href="/login" className={styles.signIn}>
          Open console <Arrow />
        </Link>
      </div>
    </header>
  );
}
