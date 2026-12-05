import { useState } from 'preact/hooks';
import {
  SETUP_STEPS,
  firstBlockingStepBefore,
  nextStep,
  previousStep,
  stepError,
  stepIndex,
  type SetupStepId,
} from '../../game/setupSteps';
import type { AnswerMode, GameMode } from '../../game/types';

import { SetupProgress } from './SetupProgress';
import { StepChoice, type ChoiceOption } from './StepChoice';
import { StepRecap, choiceRow, tablesLabel } from './StepRecap';
import { StepTables } from './StepTables';

const ANSWER_MODE_OPTIONS: readonly ChoiceOption<AnswerMode>[] = [
  { value: 'qcm', icon: '🎯', label: 'QCM', hint: '4 choix rapides', modeClass: 'mode-qcm' },
  { value: 'keyboard', icon: '⌨️', label: 'Clavier', hint: 'Tape le résultat', modeClass: 'mode-keyboard' },
];

const GAME_MODE_OPTIONS: readonly ChoiceOption<GameMode>[] = [
  { value: 'classic', icon: '⏱️', label: 'Classique', hint: '60 sec chrono', modeClass: 'mode-classic' },
  { value: 'timeattack', icon: '🔥', label: 'Time Attack', hint: 'Survie : 30 s, +/- selon tes réponses', modeClass: 'mode-timeattack' },
];

interface SoloSetupProps {
  tables: ReadonlySet<number>;
  onToggleTable: (table: number) => void;
  onSelectAll: (allSelected: boolean) => void;
  answerMode: AnswerMode;
  onAnswerModeChange: (mode: AnswerMode) => void;
  gameMode: GameMode;
  onGameModeChange: (mode: GameMode) => void;
  onStart: () => void;
  onBack: () => void;
}

type Direction = 'forward' | 'back';

/** Menu de départ Solo, une étape par page. Voir `game/setupSteps.ts` pour ajouter une étape. */
export function SoloSetup(props: SoloSetupProps) {
  const { tables, answerMode, gameMode } = props;
  const [step, setStep] = useState<SetupStepId>(SETUP_STEPS[0]!.id);
  const [direction, setDirection] = useState<Direction>('forward');
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);
  const selection = { tables, answerMode, gameMode };
  const index = stepIndex(step);
  const current = SETUP_STEPS[index]!;
  const isLast = nextStep(step) === null;

  function goTo(target: SetupStepId, dir: Direction): void {
    setError('');
    setDirection(dir);
    setStep(target);
  }

  function fail(message: string): void {
    setError(message);
    setShake(true);
    setTimeout(() => setShake(false), 400);
  }

  function handleValidate(): void {
    const message = stepError(step, selection);
    if (message) return fail(message);
    const blocking = firstBlockingStepBefore(step, selection);
    if (blocking) return goTo(blocking, 'back');
    const next = nextStep(step);
    if (next) goTo(next, 'forward');
    else props.onStart();
  }

  function handleBack(): void {
    const prev = previousStep(step);
    if (prev) goTo(prev, 'back');
    else props.onBack();
  }

  function renderStep() {
    switch (step) {
      case 'tables':
        return (
          <StepTables
            tables={tables}
            onToggleTable={(table) => {
              setError('');
              props.onToggleTable(table);
            }}
            onSelectAll={(all) => {
              setError('');
              props.onSelectAll(all);
            }}
          />
        );
      case 'answer':
        return <StepChoice options={ANSWER_MODE_OPTIONS} value={answerMode} onChange={props.onAnswerModeChange} />;
      case 'mode':
        return <StepChoice options={GAME_MODE_OPTIONS} value={gameMode} onChange={props.onGameModeChange} />;
      case 'recap':
        return (
          <StepRecap
            onEdit={(target) => goTo(target, 'back')}
            rows={[
              { step: 'tables', icon: '🔢', label: 'Tables', value: tablesLabel(tables) },
              choiceRow('answer', 'Réponse', ANSWER_MODE_OPTIONS, answerMode),
              choiceRow('mode', 'Défi', GAME_MODE_OPTIONS, gameMode),
            ]}
          />
        );
    }
  }

  return (
    <section class="screen active setup">
      <header class="setup-header">
        <button type="button" class="setup-back" aria-label="Retour" onClick={handleBack}>
          ◀
        </button>
        <SetupProgress steps={SETUP_STEPS} current={index} onJump={(target) => goTo(target, 'back')} />
      </header>

      <div key={step} class={`setup-page slide-${direction}${shake ? ' error-shake' : ''}`}>
        <p class="setup-count">
          Étape {index + 1} / {SETUP_STEPS.length}
        </p>
        <h2 class="setup-title">{current.title}</h2>
        {renderStep()}
      </div>

      <footer class="setup-footer">
        <div class="hint-error">{error}</div>
        <button type="button" class={isLast ? 'btn-start' : 'btn-next'} onClick={handleValidate}>
          {isLast ? '🚀 LANCER LA PARTIE' : 'Valider ➜'}
        </button>
      </footer>
    </section>
  );
}
