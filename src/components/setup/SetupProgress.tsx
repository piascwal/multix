import type { SetupStep, SetupStepId } from '../../game/setupSteps';
import { Icon } from '../Icon';

interface SetupProgressProps {
  steps: readonly SetupStep[];
  current: number;
  onJump: (step: SetupStepId) => void;
}

/** Barre de progression : étapes passées touchables pour y revenir. */
export function SetupProgress({ steps, current, onJump }: SetupProgressProps) {
  return (
    <ol class="setup-progress" aria-label={`Étape ${current + 1} sur ${steps.length}`}>
      {steps.map((step, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'todo';
        return (
          <li key={step.id} class={`setup-progress-step ${state}`}>
            <button
              type="button"
              disabled={i >= current}
              aria-current={i === current ? 'step' : undefined}
              onClick={() => onJump(step.id)}
            >
              <span class="setup-progress-dot">
                <Icon name={state === 'done' ? 'check' : step.icon} />
              </span>
              <span class="setup-progress-label">{step.short}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
