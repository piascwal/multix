import type { IconName } from '../components/Icon';
import type { AnswerMode, GameMode } from './types';

/**
 * Étapes du menu de départ du Dojo, affichées une par page (pensé mobile). Le multimon se choisit en
 * premier : c'est lui qu'on vient entraîner.
 *
 * Pour ajouter une étape :
 *  1. ajouter son identifiant à `SetupStepId` et une entrée dans `SETUP_STEPS`
 *     à la position voulue (avant 'recap') ;
 *  2. si l'étape exige un choix, compléter `SetupSelection` et `stepError` ;
 *  3. ajouter son rendu dans `SoloSetup.tsx` (fonction `renderStep`).
 * La navigation (suivant, retour, barre de progression) s'adapte seule.
 */
export type SetupStepId = 'tables' | 'answer' | 'mode' | 'multimon' | 'recap';

export interface SetupStep {
  id: SetupStepId;
  icon: IconName;
  /** Libellé court pour la barre de progression. */
  short: string;
  /** Titre affiché en haut de la page de l'étape. */
  title: string;
}

export const SETUP_STEPS: readonly SetupStep[] = [
  { id: 'multimon', icon: 'paw-print', short: 'Multimon', title: 'Qui entraînes-tu ?' },
  { id: 'tables', icon: 'squares-four', short: 'Tables', title: 'Choisis tes tables' },
  { id: 'answer', icon: 'keyboard', short: 'Réponse', title: 'Comment veux-tu répondre ?' },
  { id: 'mode', icon: 'timer', short: 'Défi', title: 'Choisis ton défi' },
  { id: 'recap', icon: 'rocket-launch', short: 'Go', title: 'Prêt ?' },
];

export interface SetupSelection {
  tables: ReadonlySet<number>;
  answerMode: AnswerMode;
  gameMode: GameMode;
  multimonId: string;
}

export function stepIndex(id: SetupStepId, steps: readonly SetupStep[] = SETUP_STEPS): number {
  return steps.findIndex((s) => s.id === id);
}

/** Étape suivante, ou `null` si on est sur la dernière. */
export function nextStep(id: SetupStepId, steps: readonly SetupStep[] = SETUP_STEPS): SetupStepId | null {
  const i = stepIndex(id, steps);
  return i >= 0 && i < steps.length - 1 ? steps[i + 1]!.id : null;
}

/** Étape précédente, ou `null` si on est sur la première (retour au menu). */
export function previousStep(id: SetupStepId, steps: readonly SetupStep[] = SETUP_STEPS): SetupStepId | null {
  const i = stepIndex(id, steps);
  return i > 0 ? steps[i - 1]!.id : null;
}

/** Message bloquant pour quitter l'étape, ou `null` si elle est valide. */
export function stepError(id: SetupStepId, selection: SetupSelection): string | null {
  if (id === 'tables' && selection.tables.size === 0) {
    return 'Sélectionne au moins une table de multiplication !';
  }
  return null;
}

/** Première étape invalide parmi celles qui précèdent `id` (on ne peut pas sauter une étape incomplète). */
export function firstBlockingStepBefore(
  id: SetupStepId,
  selection: SetupSelection,
  steps: readonly SetupStep[] = SETUP_STEPS
): SetupStepId | null {
  const target = stepIndex(id, steps);
  for (const step of steps.slice(0, Math.max(target, 0))) {
    if (stepError(step.id, selection)) return step.id;
  }
  return null;
}
