// Mode Aventure : six zones de cinq niveaux, de plus en plus difficiles. On part seul ; le premier niveau de
// chaque zone fait rencontrer son multimon, qui rejoint l'équipe et évolue à chaque niveau gagné de sa zone,
// jusqu'à sa forme ultime au boss. Un niveau se gagne en donnant assez de bonnes réponses avant la fin du
// compteur (Time Attack : du temps gagné à chaque bonne réponse, perdu à chaque erreur).

export interface Zone {
  id: string;
  name: string;
  /** Multimon rencontré dans la zone. */
  multimonId: string;
}

export interface Level {
  /** Position dans l'aventure, à partir de 0. */
  index: number;
  zone: number;
  /** Position dans la zone (0 : rencontre, 4 : boss). */
  step: number;
  tables: number[];
  /** Bonnes réponses à donner avant la fin du compteur. */
  goal: number;
  /** Temps de départ du compteur (ms). */
  timeMs: number;
  boss: boolean;
}

export const ZONES: readonly Zone[] = [
  { id: 'prairie', name: 'La Prairie', multimonId: 'germillon' },
  { id: 'lagon', name: 'Le Lagon', multimonId: 'plouffy' },
  { id: 'volcan', name: 'Le Volcan', multimonId: 'braizou' },
  { id: 'orage', name: 'Les Pics Orageux', multimonId: 'voltik' },
  { id: 'glacier', name: 'Le Glacier', multimonId: 'givrou' },
  { id: 'cosmos', name: 'La Nébuleuse', multimonId: 'nebulo' },
];

const ALL = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

/** Tables de chaque niveau : d'abord une table seule, puis on mélange avec celles déjà vues. */
const TABLES: number[][][] = [
  [[2], [10], [5], [2, 5, 10], [2, 5, 10]],
  [[3], [4], [3, 4], [2, 3, 4, 5], [2, 3, 4, 5, 10]],
  [[6], [9], [6, 9], [3, 6, 9], [2, 3, 4, 5, 6, 9, 10]],
  [[7], [8], [7, 8], [6, 7, 8, 9], [2, 3, 4, 5, 6, 7, 8, 9, 10]],
  [[11], [12], [11, 12], [7, 8, 11, 12], ALL],
  [[6, 7, 8], [7, 8, 9], [3, 4, 6, 7, 8, 9], [6, 7, 8, 9, 11, 12], ALL],
];

/** Évolution du multimon de la zone après chaque niveau gagné de sa zone (bébé à la rencontre). */
export const ZONE_STAGES = [0, 3, 6, 9, 11] as const;

export const LEVELS: readonly Level[] = TABLES.flatMap((zoneTables, zone) =>
  zoneTables.map((tables, step) => {
    const boss = step === zoneTables.length - 1;
    return {
      index: zone * zoneTables.length + step,
      zone,
      step,
      tables,
      goal: 8 + zone * 2 + step + (boss ? 3 : 0),
      timeMs: 30000 - zone * 1500 - (boss ? 3000 : 0),
      boss,
    };
  }),
);

/** Étoiles d'un niveau gagné : 3 avec au plus une erreur, 2 avec au plus trois, 1 sinon. */
export function starsFor(errors: number): number {
  return errors <= 1 ? 3 : errors <= 3 ? 2 : 1;
}

/** Premier niveau pas encore gagné (LEVELS.length quand l'aventure est finie). */
export function currentLevel(stars: readonly number[]): number {
  const i = LEVELS.findIndex((l) => !(stars[l.index]! > 0));
  return i < 0 ? LEVELS.length : i;
}

/** Évolution d'un multimon de l'aventure (-1 : pas encore rencontré). */
export function adventureStage(stars: readonly number[], multimonId: string): number {
  const zone = ZONES.findIndex((z) => z.multimonId === multimonId);
  if (zone < 0) return -1;
  let stage = -1;
  for (const l of LEVELS) if (l.zone === zone && stars[l.index]! > 0) stage = Math.max(stage, ZONE_STAGES[l.step]!);
  return stage;
}

/**
 * Compagnon d'un niveau : le multimon de la zone une fois rencontré, sinon celui de la zone d'avant. Le tout
 * premier niveau se joue seul.
 */
export function companionFor(stars: readonly number[], level: Level): { multimonId: string; stage: number } | null {
  for (let z = level.zone; z >= 0; z--) {
    const id = ZONES[z]!.multimonId;
    const stage = adventureStage(stars, id);
    if (stage >= 0) return { multimonId: id, stage };
  }
  return null;
}

export const totalStars = (stars: readonly number[]) => stars.reduce((s, n) => s + (n ?? 0), 0);
