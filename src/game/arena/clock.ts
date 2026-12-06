import { timeAttackBonusMs } from '../scoring';

/**
 * Compteur d'un joueur en Time Attack de duel : il fond en continu, une bonne réponse
 * en rajoute (comme en solo), une erreur en retire. Pour qu'une partie entre bons
 * joueurs finisse quand même, le compteur fond de plus en plus vite.
 */

/** Temps retiré par une erreur, comme en solo. */
export const WRONG_PENALTY_MS = 3000;
/** Toutes les ACCEL_EVERY_MS de partie, le compteur fond ACCEL_STEP fois plus vite. */
export const ACCEL_EVERY_MS = 20_000;
export const ACCEL_STEP = 0.15;

/** Vitesse de fonte du compteur après `elapsedMs` de partie (1 = temps réel). */
export function drainRate(elapsedMs: number): number {
  return 1 + Math.floor(Math.max(0, elapsedMs) / ACCEL_EVERY_MS) * ACCEL_STEP;
}

/**
 * Fait avancer un compteur de `deltaMs` de temps réel, la partie en étant à `elapsedMs`.
 * Ne descend jamais sous 0.
 */
export function drain(leftMs: number, elapsedMs: number, deltaMs: number): number {
  return Math.max(0, leftMs - deltaMs * drainRate(elapsedMs));
}

/** Nouveau compteur après une réponse (le temps de réponse sert au bonus, comme en solo). */
export function afterAnswer(leftMs: number, correct: boolean, responseMs: number): number {
  if (correct) return leftMs + timeAttackBonusMs(responseMs);
  return Math.max(0, leftMs - WRONG_PENALTY_MS);
}

export interface ClockStanding {
  /** Temps restant ; 0 = éliminé. */
  leftMs: number;
  /** Bonnes réponses, pour départager et pour l'affichage. */
  correct: number;
  /** Moment (temps de partie) où le compteur est tombé à 0, sinon null. */
  outAtMs: number | null;
}

/**
 * Classement : d'abord ceux qui ont encore du temps (le plus de temps en tête),
 * puis les éliminés, du dernier tombé au premier. Renvoie les indices des joueurs.
 */
export function clockRanking(players: readonly ClockStanding[]): number[] {
  const key = (p: ClockStanding) => (p.outAtMs === null ? [1, p.leftMs, p.correct] : [0, p.outAtMs, p.correct]);
  return players
    .map((_, i) => i)
    .sort((a, b) => {
      const ka = key(players[a]!);
      const kb = key(players[b]!);
      for (let k = 0; k < ka.length; k++) if (ka[k] !== kb[k]) return kb[k]! - ka[k]!;
      return a - b;
    });
}

/** La partie s'arrête quand il ne reste qu'un joueur (ou plus personne) avec du temps. */
export function clockIsOver(players: readonly ClockStanding[]): boolean {
  return players.filter((p) => p.outAtMs === null).length <= 1;
}
