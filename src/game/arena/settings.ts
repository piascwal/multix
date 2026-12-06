/**
 * Réglages d'un duel (local ou en réseau) : le mode de jeu et sa longueur.
 *
 * - `race` : tout le monde a la même question, le plus rapide marque ; premier à `target` points.
 * - `timeattack` : chacun ses questions, à son rythme, avec son propre compteur ; le dernier
 *   à qui il reste du temps gagne, et l'on voit fondre le compteur des autres.
 * - `combat` : même question pour tous, comme la course ; le plus rapide attaque le multimon
 *   d'un adversaire, d'autant plus fort qu'il a été rapide. Le dernier multimon debout gagne.
 */
export type DuelMode = 'race' | 'timeattack' | 'combat';

export const DUEL_MODES: readonly DuelMode[] = ['race', 'timeattack', 'combat'];

/** Choix de longueur proposés pour chaque mode (bonnes réponses, secondes, points de vie). */
export const LENGTH_CHOICES: Readonly<Record<DuelMode, readonly number[]>> = {
  race: [10, 20, 30, 50],
  timeattack: [30, 60, 120],
  combat: [100, 150, 250],
};

/** Longueur par défaut de chaque mode : celle d'avant pour la course (10 bonnes réponses). */
export const DEFAULT_LENGTH: Readonly<Record<DuelMode, number>> = {
  race: 10,
  timeattack: 60,
  combat: 150,
};

export interface DuelSettings {
  mode: DuelMode;
  /** Bonnes réponses à atteindre (course), secondes au départ (time attack) ou points de vie (combat). */
  length: number;
}

export const DEFAULT_SETTINGS: DuelSettings = { mode: 'race', length: DEFAULT_LENGTH.race };

/** Chaque joueur a-t-il ses propres questions (Time Attack) ou une question commune (course, combat) ? */
export function isSelfPaced(mode: DuelMode): boolean {
  return mode === 'timeattack';
}

/** Texte court d'une longueur, pour les boutons et le récapitulatif. */
export function lengthLabel(mode: DuelMode, length: number): string {
  if (mode === 'race') return `${length} pts`;
  if (mode === 'combat') return `${length} PV`;
  return length < 60 ? `${length} s` : `${length / 60} min`;
}

/** Valide des réglages reçus du réseau ou relus du stockage. */
export function parseSettings(v: unknown): DuelSettings | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  const mode = DUEL_MODES.find((m) => m === o.mode);
  if (!mode || typeof o.length !== 'number' || !LENGTH_CHOICES[mode].includes(o.length)) return null;
  return { mode, length: o.length };
}

/** Change de mode en gardant une longueur valable pour le nouveau mode. */
export function withMode(settings: DuelSettings, mode: DuelMode): DuelSettings {
  if (settings.mode === mode) return settings;
  return { mode, length: DEFAULT_LENGTH[mode] };
}
