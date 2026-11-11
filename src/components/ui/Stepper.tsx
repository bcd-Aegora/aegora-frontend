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
              ? "border-brand-indigo bg-brand-indigo text-white shadow-[0_10px_22px_-14px_#192b7870]"
              : "border-[#d9dff4] bg-white/80 text-[#2f3f78]"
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
