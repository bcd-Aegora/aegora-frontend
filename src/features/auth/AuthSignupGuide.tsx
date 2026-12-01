import { ConsoleIcon, KeyIcon, WorkspaceIcon } from "./authGuideIcons";

/** Compact signup sequence — icons only where the order itself needs to be clear. */

const STEPS = [
  {
    title: "Name the workspace",
    detail: "The space for your agents and policies",
    icon: WorkspaceIcon,
  },
  {
    title: "Add your sign-in",
    detail: "Email and a password for this console",
    icon: KeyIcon,
  },
  {
    title: "Open the console",
    detail: "Review decisions before any live settlement",
    icon: ConsoleIcon,
  },
] as const;

export function AuthSignupGuide() {
  return (
    <ol className="auth-signupGuide" aria-label="How to create a workspace">
      {STEPS.map((step) => {
        const Icon = step.icon;
        return (
          <li key={step.title} className="auth-signupGuideStep">
            <span className="auth-signupGuideMark">
              <Icon />
            </span>
            <span className="auth-signupGuideCopy">
              <span className="auth-signupGuideTitle">{step.title}</span>
              <span className="auth-signupGuideDetail">{step.detail}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
