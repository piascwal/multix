// Calculs à travailler, en raisonnant par calcul et non par table : 3 × 7 et 7 × 3 sont un seul calcul.
// Sert au niveau bonus proposé dans le bilan : on y rejoue seulement ces calculs, dans les deux sens.
import type { AnswerRecord } from './review';
import type { Question } from './types';
import { MAX_TABLE } from './tables';
import { POINTS_PER_EVOLUTION } from './multimon/evolution';

/** Un calcul, rangé avec le plus petit facteur en premier (3 × 7 pour 7 × 3). */
export interface Fact {
  a: number;
  b: number;
}

export const factOf = (x: number, y: number): Fact => (x <= y ? { a: x, b: y } : { a: y, b: x });
export const factKey = (f: Fact) => `${f.a}x${f.b}`;

/** Nombre de calculs au plus dans un niveau bonus. */
export const MAX_BONUS_FACTS = 6;
/** Points d'évolution doublés pendant un niveau bonus. */
export const BONUS_MULTIPLIER = 2;
/** Gain maximal d'un niveau bonus : deux évolutions, quel que soit le score. */
export const BONUS_MAX_GAIN = 2 * POINTS_PER_EVOLUTION;
/** Bonnes réponses qui terminent un niveau bonus : chaque calcul deux fois dans chaque sens, entre ces bornes. */
const BONUS_MIN_GOAL = 8;
const BONUS_MAX_GOAL = 20;
/** Hésitation : au moins ce rapport avec le temps moyen du joueur, et au moins ce temps. */
const SLOW_RATIO = 1.5;
const SLOW_MIN_MS = 2500;

/** Réponse compacte de l'historique : [table, multiplicateur, juste (1/0)]. */
type Compact = [number, number, number];

/**
 * Calculs à retravailler, du plus fragile au moins fragile : une erreur dans la partie pèse 3, une
 * hésitation 1, et une erreur des parties précédentes 1 (seulement si le calcul a été raté au moins deux
 * fois sur ces parties, pour ne pas ressortir une étourderie isolée).
 */
export function factsToTrain(answers: readonly AnswerRecord[], previous: readonly Compact[][] = []): Fact[] {
  const weight = new Map<string, { fact: Fact; w: number }>();
  const add = (x: number, y: number, w: number) => {
    const fact = factOf(x, y);
    const key = factKey(fact);
    const entry = weight.get(key) ?? { fact, w: 0 };
    entry.w += w;
    weight.set(key, entry);
  };

  const times = answers.filter((a) => a.correct).map((a) => a.timeMs);
  const avg = times.length ? times.reduce((s, t) => s + t, 0) / times.length : null;
  for (const a of answers) {
    if (!a.correct) add(a.table, a.multiplier, 3);
    else if (avg !== null && times.length >= 4 && a.timeMs >= SLOW_MIN_MS && a.timeMs >= avg * SLOW_RATIO) add(a.table, a.multiplier, 1);
  }

  const pastMisses = new Map<string, number>();
  for (const game of previous)
    for (const [t, m, ok] of game) if (!ok) pastMisses.set(factKey(factOf(t, m)), (pastMisses.get(factKey(factOf(t, m))) ?? 0) + 1);
  for (const [key, misses] of pastMisses) {
    if (misses < 2) continue;
    const [a, b] = key.split('x').map(Number) as [number, number];
    add(a, b, 1);
  }

  return [...weight.values()]
    // pas de table de 1, ni de calculs des anciennes tables de 11 et 12 restés dans l'historique
    .filter((e) => e.fact.a > 1 && e.fact.b <= MAX_TABLE)
    .sort((x, y) => y.w - x.w || x.fact.a - y.fact.a || x.fact.b - y.fact.b)
    .slice(0, MAX_BONUS_FACTS)
    .map((e) => e.fact);
}

/** Questions d'un niveau bonus : chaque calcul dans les deux sens (7 × 3 et 3 × 7). */
export function bonusQuestions(facts: readonly Fact[]): Question[] {
  const questions: Question[] = [];
  for (const f of facts) {
    questions.push({ table: f.a, multiplier: f.b });
    if (f.a !== f.b) questions.push({ table: f.b, multiplier: f.a });
  }
  return questions;
}

/** Tables concernées par ces calculs (les deux facteurs de chacun). */
export function tablesOf(facts: readonly Fact[]): number[] {
  return [...new Set(facts.flatMap((f) => [f.a, f.b]))].filter((t) => t > 1).sort((x, y) => x - y);
}

/**
 * Bonnes réponses à donner pour finir un niveau bonus : deux passages sur ses questions, entre 8 et 20.
 * Sans ce but, le chrono du Time Attack se rallonge à chaque bonne réponse et le niveau ne finit jamais.
 */
export function bonusGoal(facts: readonly Fact[]): number {
  const n = bonusQuestions(facts).length;
  return Math.min(BONUS_MAX_GOAL, Math.max(BONUS_MIN_GOAL, 2 * n));
}
