// Mode Aventure : six zones de douze niveaux, de plus en plus difficiles. On part seul ; le premier niveau de
// chaque zone fait rencontrer son multimon, qui rejoint l'équipe et gagne une évolution à chaque niveau gagné
// de sa zone : 12 niveaux, 12 formes, la forme ultime au boss. Un niveau se gagne en donnant assez de bonnes
// réponses avant la fin du compteur (Time Attack : du temps gagné à chaque bonne réponse, perdu à chaque
// erreur).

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
  /** Position dans la zone (0 : rencontre, 11 : boss) : c'est aussi l'évolution qu'il fait atteindre. */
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

/** Zone où vit un multimon : son décor sert aussi au dojo. */
export const zoneOf = (multimonId: string): string => ZONES.find((z) => z.multimonId === multimonId)?.id ?? 'prairie';

/** Niveaux par zone : un par évolution du multimon de la zone. */
export const LEVELS_PER_ZONE = 12;

/**
 * Tables de chaque niveau, zone par zone (le dernier est le boss). Chaque table est d'abord découverte seule,
 * de la plus simple à la plus dure (10, 2, 5, 3, 4, puis 9, 6, 8 et enfin 7), une seule fois. Ensuite on la
 * mélange avec d'autres, de plus en plus dures : les tables simples ne reviennent qu'en renfort, les tables
 * difficiles (6, 7, 8, 9) reviennent souvent.
 */
const ZONE_TABLES: readonly (readonly number[])[][] = [
  // la Prairie : découverte des tables simples, puis 3 et 4
  [[10], [2], [5], [2, 5, 10], [3], [2, 3], [3, 5, 10], [4], [3, 4], [2, 4, 5], [3, 4, 10], [2, 3, 4, 5, 10]],
  // le Lagon : découverte de 9 et 6, mélangées aux tables moyennes
  [[9], [3, 9], [6], [4, 6], [6, 9], [3, 6, 9], [4, 6, 9], [5, 6, 9], [3, 4, 6, 9], [2, 4, 6, 9], [3, 4, 5, 6, 9], [2, 3, 4, 5, 6, 9, 10]],
  // le Volcan : découverte de 8
  [[8], [4, 8], [6, 8], [8, 9], [3, 6, 8], [4, 8, 9], [6, 8, 9], [3, 4, 8], [4, 6, 8, 9], [3, 8, 9], [3, 4, 6, 8, 9], [2, 3, 4, 5, 6, 8, 9, 10]],
  // les Pics Orageux : découverte de 7, la plus dure
  [[7], [3, 7], [7, 9], [6, 7], [7, 8], [4, 7, 8], [6, 7, 9], [3, 7, 8], [6, 7, 8], [7, 8, 9], [4, 6, 7, 8, 9], [3, 4, 6, 7, 8, 9]],
  // le Glacier : les tables difficiles, par deux puis par trois
  [[6, 8], [7, 9], [8, 9], [6, 7, 9], [4, 7, 8], [7, 8, 9], [6, 8, 9], [3, 6, 7, 8], [6, 7, 8, 9], [4, 7, 8, 9], [3, 4, 6, 7, 8, 9], [2, 3, 4, 6, 7, 8, 9]],
  // la Nébuleuse : grands mélanges, jusqu'à toutes les tables au boss final
  [[7, 8], [6, 7, 9], [6, 8, 9], [6, 7, 8, 9], [4, 7, 8], [3, 6, 7, 8, 9], [4, 6, 7, 8, 9], [7, 8, 9], [3, 4, 6, 7, 8, 9], [6, 7, 8, 9], [3, 4, 5, 6, 7, 8, 9], [2, 3, 4, 5, 6, 7, 8, 9, 10]],
];

/** Tables des 12 niveaux d'une zone. */
export function zoneTables(zone: number): number[][] {
  return ZONE_TABLES[zone]!.map((tables) => [...tables].sort((a, b) => a - b));
}

export const LEVELS: readonly Level[] = ZONES.flatMap((_, zone) =>
  zoneTables(zone).map((tables, step) => {
    const index = zone * LEVELS_PER_ZONE + step;
    const boss = step === LEVELS_PER_ZONE - 1;
    return {
      index,
      zone,
      step,
      tables,
      // de 10 bonnes réponses au premier niveau à 25 au dernier ; le boss en demande 3 de plus
      goal: 10 + Math.round((index * 15) / (ZONES.length * LEVELS_PER_ZONE - 1)) + (boss ? 3 : 0),
      // de 30 s à 21 s au départ du chrono ; 3 s de moins pour le boss
      timeMs: 30000 - Math.round((index * 9000) / (ZONES.length * LEVELS_PER_ZONE - 1) / 500) * 500 - (boss ? 3000 : 0),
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
  for (const l of LEVELS) if (l.zone === zone && stars[l.index]! > 0) stage = Math.max(stage, l.step);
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

/** La zone est terminée (son boss est vaincu) : son badge est gagné. */
export const zoneCleared = (stars: readonly number[], zone: number) => (stars[(zone + 1) * LEVELS_PER_ZONE - 1] ?? 0) > 0;
