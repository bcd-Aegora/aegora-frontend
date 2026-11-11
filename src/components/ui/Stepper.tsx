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
              ? "border-transparent bg-brand-indigo text-white shadow-[0_10px_22px_-14px_#192b7870]"
              : "border-transparent bg-white/80 text-[#2f3f78] shadow-[0_1px_2px_#192b780d,0_8px_18px_-12px_#3a4aa83d]"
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
