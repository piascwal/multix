export interface ChoiceOption<T extends string> {
  value: T;
  icon: string;
  label: string;
  hint: string;
  modeClass: string;
}

interface StepChoiceProps<T extends string> {
  options: readonly ChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/** Grandes cartes à toucher : une seule option active à la fois. */
export function StepChoice<T extends string>({ options, value, onChange }: StepChoiceProps<T>) {
  return (
    <div class="choice-list" role="radiogroup">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            class={`choice-card ${opt.modeClass}${active ? ' active' : ''}`}
            onClick={() => onChange(opt.value)}
          >
            <span class="choice-card-icon">{opt.icon}</span>
            <span class="choice-card-text">
              <span class="choice-card-title">{opt.label}</span>
              <span class="choice-card-hint">{opt.hint}</span>
            </span>
            <span class="choice-card-check" aria-hidden="true">
              {active ? '✔' : ''}
            </span>
          </button>
        );
      })}
    </div>
  );
}
