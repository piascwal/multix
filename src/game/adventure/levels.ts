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

/** Niveaux par zone : un par évolution du multimon de la zone. */
export const LEVELS_PER_ZONE = 12;

/** Tables travaillées dans chaque zone, de la plus simple à la plus dure. */
const FOCUS: number[][] = [
  [2, 10, 5],
  [3, 4],
  [6, 9],
  [7, 8],
  [11, 12],
  [7, 8, 9, 6, 12],
];

const uniq = (tables: number[]) => [...new Set(tables)].sort((a, b) => a - b);

/**
 * Tables des 12 niveaux d'une zone : chaque table travaillée seule, puis ensemble, puis mélangées petit à
 * petit avec celles des zones d'avant (les dernières vues d'abord), jusqu'au boss qui reprend tout.
 */
export function zoneTables(zone: number): number[][] {
  const focus = FOCUS[zone]!;
  // tables des zones d'avant, dans l'ordre où on les a rencontrées
  const before = [...new Set(FOCUS.slice(0, zone).flat())];
  const recent = (n: number) => before.slice(-n);
  const at = (i: number) => [focus[i % focus.length]!];
  return [
    at(0),
    at(1),
    uniq(focus.slice(0, 2)),
    at(2),
    uniq(focus),
    uniq([...at(0), ...recent(1)]),
    uniq([...focus, ...recent(1)]),
    uniq([...at(1), ...recent(2)]),
    uniq([...focus, ...recent(2)]),
    uniq([...focus, ...recent(3)]),
    uniq([...focus, ...before]),
    uniq([...focus, ...before]),
  ].map((t) => (t.length ? t : focus));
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
      // de 8 bonnes réponses au premier niveau à 25 au dernier ; le boss en demande 3 de plus
      goal: 8 + Math.round((index * 14) / (ZONES.length * LEVELS_PER_ZONE - 1)) + (boss ? 3 : 0),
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
