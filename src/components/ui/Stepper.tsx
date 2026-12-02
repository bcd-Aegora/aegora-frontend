type StepperProps = {
  steps: readonly string[];
  /** Zero-based index of the current step. */
  current: number;
  label: string;
};

/** Numbered progress list for guided flows. State is carried by text ("complete") as well as colour. */
export function Stepper({ steps, current, label }: StepperProps) {
  return (
    <ol aria-label={label} className="grid grid-cols-2 gap-2 sm:grid-cols-5">
      {steps.map((step, index) => (
        <li
          key={step}
          aria-current={current === index ? "step" : undefined}
          className={`rounded-xl border px-3 py-3 text-sm ${
            current === index
              ? "ui-selected-fill border-transparent bg-[var(--brand-fill)] text-[var(--brand-on-fill)] shadow-[0_10px_22px_-14px_#192b7870]"
              : "border-transparent bg-[color-mix(in_srgb,var(--surface)_80%,transparent)] text-ink shadow-[0_1px_2px_#192b780d,0_8px_18px_-12px_#3a4aa83d]"
          }`}
        >
          <span className="mb-1 block text-xs opacity-75">
            0{index + 1}
            {index < current ? " · complete" : ""}
          </span>
          {step}
        </li>
      ))}
    </ol>
  );
}
