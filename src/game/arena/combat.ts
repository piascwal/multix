/**
 * Combat de multimon : chaque joueur a des points de vie. Une bonne réponse attaque
 * l'adversaire le plus en forme, d'autant plus fort qu'elle est rapide ; une erreur
 * coûte un peu de vie à son auteur (sinon, en QCM, taper au hasard serait gratuit).
 * Le dernier multimon debout gagne. Pur et testé : l'interface et le réseau s'y fient.
 */

/** Dégâts d'une réponse très rapide, et d'une réponse lente. */
export const MAX_DAMAGE = 20;
export const MIN_DAMAGE = 6;
/** En dessous : dégâts maximaux. Au-delà de SLOW_MS : dégâts minimaux. Entre les deux : linéaire. */
export const FAST_MS = 1500;
export const SLOW_MS = 8000;
/** Vie perdue par une erreur. */
export const MISS_DAMAGE = 4;
/** Bonus « super efficace » quand le type de l'attaquant domine celui de la cible. */
export const TYPE_BONUS = 1.25;
/** Bonus par évolution atteinte (forme 0 : aucun ; forme 11 : +22 %). */
export const STAGE_BONUS = 0.02;

/**
 * Qui domine qui, par identifiant de multimon : deux cycles de trois, pour que
 * chacun ait exactement un type faible et un type fort.
 */
const STRONG_AGAINST: Readonly<Record<string, string>> = {
  braizou: 'germillon', // le feu brûle la plante
  germillon: 'plouffy', // la plante boit l'eau
  plouffy: 'braizou', // l'eau éteint le feu
  voltik: 'nebulo', // la foudre déchire le cosmos
  nebulo: 'givrou', // le cosmos fait fondre la glace
  givrou: 'voltik', // la glace isole de la foudre
};

export function isStrongAgainst(attacker: string, target: string): boolean {
  return STRONG_AGAINST[attacker] === target;
}

/** Dégâts de base selon le temps de réponse (handicap compris). */
export function speedDamage(reactionMs: number): number {
  const t = Math.min(1, Math.max(0, (reactionMs - FAST_MS) / (SLOW_MS - FAST_MS)));
  return MAX_DAMAGE - t * (MAX_DAMAGE - MIN_DAMAGE);
}

export interface Fighter {
  /** Identifiant du multimon (pour les types). */
  multimonId: string;
  /** Évolution du multimon (0 = forme bébé). */
  stage: number;
  hp: number;
  maxHp: number;
  /** Ordre de KO (0 = premier tombé), null tant qu'il est debout. */
  koRank: number | null;
}

export function createFighter(multimonId: string, stage: number, maxHp: number): Fighter {
  return { multimonId, stage: Math.max(0, Math.round(stage)), hp: maxHp, maxHp, koRank: null };
}

export function attackDamage(attacker: Fighter, target: Fighter, reactionMs: number): { damage: number; strong: boolean } {
  const strong = isStrongAgainst(attacker.multimonId, target.multimonId);
  const raw = speedDamage(reactionMs) * (1 + attacker.stage * STAGE_BONUS) * (strong ? TYPE_BONUS : 1);
  return { damage: Math.round(raw), strong };
}

const alive = (f: Fighter) => f.koRank === null;

/** Cible d'une attaque : l'adversaire debout qui a le plus de vie (à égalité, le premier). */
export function pickTarget(fighters: readonly Fighter[], attacker: number): number | null {
  let best: number | null = null;
  fighters.forEach((f, i) => {
    if (i === attacker || !alive(f)) return;
    if (best === null || f.hp > fighters[best]!.hp) best = i;
  });
  return best;
}

export type CombatEvent =
  | { kind: 'hit'; attacker: number; target: number; damage: number; strong: boolean; ko: boolean }
  | { kind: 'miss'; player: number; damage: number; ko: boolean };

function knockOut(fighters: Fighter[], i: number): boolean {
  const f = fighters[i]!;
  if (f.hp > 0 || !alive(f)) return false;
  f.koRank = fighters.filter((x) => !alive(x)).length;
  return true;
}

/** Bonne réponse de `attacker` : renvoie les combattants à jour et l'événement, ou null si rien ne se passe. */
export function applyHit(
  fighters: readonly Fighter[],
  attacker: number,
  reactionMs: number,
): { fighters: Fighter[]; event: CombatEvent } | null {
  if (combatIsOver(fighters) || !fighters[attacker] || !alive(fighters[attacker])) return null;
  const target = pickTarget(fighters, attacker);
  if (target === null) return null;
  const next = fighters.map((f) => ({ ...f }));
  const { damage, strong } = attackDamage(next[attacker]!, next[target]!, reactionMs);
  next[target]!.hp = Math.max(0, next[target]!.hp - damage);
  const ko = knockOut(next, target);
  return { fighters: next, event: { kind: 'hit', attacker, target, damage, strong, ko } };
}

/** Erreur de `player` : il perd un peu de vie (et peut tomber KO). */
export function applyMiss(fighters: readonly Fighter[], player: number): { fighters: Fighter[]; event: CombatEvent } | null {
  if (combatIsOver(fighters) || !fighters[player] || !alive(fighters[player])) return null;
  const next = fighters.map((f) => ({ ...f }));
  next[player]!.hp = Math.max(0, next[player]!.hp - MISS_DAMAGE);
  const ko = knockOut(next, player);
  return { fighters: next, event: { kind: 'miss', player, damage: MISS_DAMAGE, ko } };
}

/** Le combat s'arrête quand il reste au plus un multimon debout. */
export function combatIsOver(fighters: readonly Fighter[]): boolean {
  return fighters.filter(alive).length <= 1;
}

/** Classement : les multimons debout (le plus de vie en tête), puis les KO, du dernier tombé au premier. */
export function combatRanking(fighters: readonly Fighter[]): number[] {
  return fighters
    .map((_, i) => i)
    .sort((a, b) => {
      const fa = fighters[a]!;
      const fb = fighters[b]!;
      if (alive(fa) !== alive(fb)) return alive(fa) ? -1 : 1;
      if (alive(fa)) return fb.hp - fa.hp || a - b;
      return fb.koRank! - fa.koRank! || a - b;
    });
}
