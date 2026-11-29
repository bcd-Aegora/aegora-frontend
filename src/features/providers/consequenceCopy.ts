export type CatalogAction = "PAUSE" | "RESUME" | "RISKY_ALLOW";

export type CatalogConsequenceContext = {
  demo: boolean;
  action: CatalogAction;
};

export function getConsequenceCopy(ctx: CatalogConsequenceContext): string {
  if (ctx.action === "PAUSE") {
    return ctx.demo
      ? "Demo only: this pause is saved in this browser. Settle will not use the service while it is inactive."
      : "The service becomes inactive. Settle will not use it while paused. The pause is recorded in history.";
  }
  if (ctx.action === "RESUME") {
    return ctx.demo
      ? "Demo only: this resume is saved in this browser. Agents may propose payments; Spending rules still decide each one."
      : "The service becomes Active. Agents may propose payments; each payment is still checked against Spending rules.";
  }
  return ctx.demo
    ? "Demo only: allowing this risky service is saved in this browser. Policies that require verified providers will still refuse payments."
    : "Agents will be able to propose payments. Policies that require verified providers will still refuse them, and every payment is checked against policy first.";
}

export function getConfirmIntro(ctx: CatalogConsequenceContext): string {
  if (ctx.action === "PAUSE") {
    return ctx.demo
      ? "Demo only: pause this service in your browser catalog?"
      : "Pause this service so settle cannot use it while inactive?";
  }
  if (ctx.action === "RESUME") {
    return ctx.demo
      ? "Demo only: mark this service Active in your browser catalog?"
      : "Resume this service so it is Active in the catalog again?";
  }
  return ctx.demo
    ? "Demo only: allow this risky service in your browser catalog?"
    : "Allow this service despite verification or health risk?";
}

export function getRegisterServiceConsequence(demo: boolean): string {
  if (demo) {
    return "Demo only: this registration is temporary and will disappear when the page is refreshed. No payment or backend registration occurs.";
  }
  return "Aegora saves this service as Active. Agents can request payments to it right away. Each payment is still checked against the agent's Spending rules, and is blocked unless the provider is marked verified. You can pause it from the catalog.";
}