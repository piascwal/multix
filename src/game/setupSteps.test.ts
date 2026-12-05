import { describe, expect, it } from 'vitest';
import {
  SETUP_STEPS,
  firstBlockingStepBefore,
  nextStep,
  previousStep,
  stepError,
  stepIndex,
  type SetupSelection,
} from './setupSteps';

const base: SetupSelection = { tables: new Set([2, 3]), answerMode: 'qcm', gameMode: 'classic', multimonId: 'braizou' };
const empty: SetupSelection = { ...base, tables: new Set() };

describe('étapes du menu de départ', () => {
  it('commence par les tables et finit par le récapitulatif', () => {
    expect(SETUP_STEPS[0]!.id).toBe('tables');
    expect(SETUP_STEPS[SETUP_STEPS.length - 1]!.id).toBe('recap');
  });

  it('enchaîne tables → réponse → défi → multimon → récap', () => {
    expect(nextStep('tables')).toBe('answer');
    expect(nextStep('answer')).toBe('mode');
    expect(nextStep('mode')).toBe('multimon');
    expect(nextStep('multimon')).toBe('recap');
    expect(nextStep('recap')).toBeNull();
  });

  it('revient en arrière et sort du menu depuis la première étape', () => {
    expect(previousStep('recap')).toBe('multimon');
    expect(previousStep('answer')).toBe('tables');
    expect(previousStep('tables')).toBeNull();
  });

  it('accepte une liste d’étapes personnalisée (étape insérée)', () => {
    const steps = [SETUP_STEPS[0]!, SETUP_STEPS[SETUP_STEPS.length - 1]!];
    expect(nextStep('tables', steps)).toBe('recap');
    expect(stepIndex('answer', steps)).toBe(-1);
    expect(nextStep('answer', steps)).toBeNull();
  });

  it('bloque l’étape des tables tant qu’aucune n’est choisie', () => {
    expect(stepError('tables', empty)).toMatch(/au moins une table/);
    expect(stepError('tables', base)).toBeNull();
    expect(stepError('answer', empty)).toBeNull();
  });

  it('empêche de sauter vers une étape si une précédente est incomplète', () => {
    expect(firstBlockingStepBefore('recap', empty)).toBe('tables');
    expect(firstBlockingStepBefore('tables', empty)).toBeNull();
    expect(firstBlockingStepBefore('recap', base)).toBeNull();
  });
});
