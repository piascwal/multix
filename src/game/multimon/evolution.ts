// Évolution d'un multimon pendant une partie : une nouvelle forme tous les POINTS_PER_EVOLUTION points.
// Les évolutions sont numérotées à partir de 0 (forme bébé).

export const POINTS_PER_EVOLUTION = 500;

/** Évolution atteinte avec ce score (plafonnée à la forme ultime). */
export function stageForScore(score: number, stageCount: number): number {
  return Math.max(0, Math.min(stageCount - 1, Math.floor(score / POINTS_PER_EVOLUTION)));
}

/** Score nécessaire pour atteindre cette évolution. */
export function scoreForStage(stage: number): number {
  return stage * POINTS_PER_EVOLUTION;
}

/** Avancée vers l'évolution suivante, entre 0 et 1 (1 une fois la forme ultime atteinte). */
export function progressToNext(score: number, stageCount: number): number {
  if (stageForScore(score, stageCount) >= stageCount - 1) return 1;
  return (Math.max(0, score) % POINTS_PER_EVOLUTION) / POINTS_PER_EVOLUTION;
}

/** Points restants avant l'évolution suivante, ou null une fois la forme ultime atteinte. */
export function pointsToNext(score: number, stageCount: number): number | null {
  const stage = stageForScore(score, stageCount);
  if (stage >= stageCount - 1) return null;
  return scoreForStage(stage + 1) - Math.max(0, score);
}
