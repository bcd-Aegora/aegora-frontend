import { passwordRules } from "@/lib/auth/validation";

/** Live checklist for a new password. Each state differs by mark and wording, not colour alone. */
export function PasswordRules({ id, password }: { id: string; password: string }) {
  return (
    <ul id={id} aria-label="Password requirements" className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0">
      {passwordRules(password).map((rule) => (
        <li
          key={rule.key}
          className={`flex items-center gap-1.5 text-xs transition-colors ${
            rule.met ? "font-semibold text-ok-ink" : "text-brand-muted"
          }`}
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            {rule.met ? <path d="m3.25 8.5 3 3 6.5-7" /> : <circle cx="8" cy="8" r="4.25" />}
          </svg>
          {rule.label}
          <span className="sr-only">{rule.met ? ", done" : ", not yet"}</span>
        </li>
      ))}
    </ul>
  );
}
