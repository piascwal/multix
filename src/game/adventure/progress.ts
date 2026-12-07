// Progression de l'aventure, gardée sur l'appareil : les étoiles de chaque niveau et le mode de réponse.
import type { AnswerMode } from '../types';

// v2 : 72 niveaux (une évolution par niveau) ; l'ancienne aventure à 30 niveaux n'est pas reprise
const STORAGE_KEY = 'multifusion_adventure_v2';

export interface AdventureProgress {
  /** Étoiles de chaque niveau (0 ou absent : pas encore gagné). */
  stars: number[];
  answerMode: AnswerMode;
}

export function loadAdventure(): AdventureProgress {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<AdventureProgress>;
    return {
      stars: Array.isArray(parsed.stars) ? parsed.stars.map((n) => (typeof n === 'number' ? n : 0)) : [],
      answerMode: parsed.answerMode === 'qcm' ? 'qcm' : 'keyboard',
    };
  } catch {
    return { stars: [], answerMode: 'keyboard' };
  }
}

export function saveAdventure(progress: AdventureProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // stockage indisponible : l'aventure vaut pour cette session
  }
}

/** Enregistre un niveau gagné (on garde le meilleur nombre d'étoiles). */
export function winLevel(progress: AdventureProgress, index: number, stars: number): AdventureProgress {
  const next = [...progress.stars];
  while (next.length <= index) next.push(0);
  next[index] = Math.max(next[index] ?? 0, stars);
  return { ...progress, stars: next };
}

/** Repart du niveau 1 (réglages), en gardant le mode de réponse. */
export function resetAdventure(): void {
  saveAdventure({ ...loadAdventure(), stars: [] });
}
