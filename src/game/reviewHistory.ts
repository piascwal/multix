// Historique léger des dernières parties (sur l'appareil), pour repérer une table qui reste difficile
// d'une partie à l'autre, et pas seulement aujourd'hui.
import type { AnswerRecord } from './review';

const STORAGE_KEY = 'multifusion_answers_history';
/** Nombre de parties gardées. */
const MAX_GAMES = 10;

/** Une réponse compacte : [table, multiplicateur, juste (1/0)]. */
type Compact = [number, number, number];

function load(): Compact[][] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(parsed) ? (parsed as Compact[][]) : [];
  } catch {
    return [];
  }
}

/** Ajoute une partie à l'historique et renvoie les précédentes (sans celle-ci). */
export function pushGame(answers: readonly AnswerRecord[]): Compact[][] {
  const previous = load();
  if (answers.length) {
    const games = [...previous, answers.map((a): Compact => [a.table, a.multiplier, a.correct ? 1 : 0])].slice(-MAX_GAMES);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(games));
    } catch {
      // stockage indisponible : le bilan se limite à la partie
    }
  }
  return previous;
}

export interface LastingWeakness {
  table: number;
  games: number;
  attempts: number;
  pct: number;
}

/**
 * Tables souvent ratées sur les parties précédentes : au moins 8 questions sur 2 parties ou plus, et
 * moins de 80 % de réussite.
 */
export function lastingWeaknesses(previous: Compact[][]): LastingWeakness[] {
  const stats = new Map<number, { games: Set<number>; ok: number; total: number }>();
  previous.forEach((game, g) => {
    for (const [table, , ok] of game) {
      const s = stats.get(table) ?? { games: new Set<number>(), ok: 0, total: 0 };
      s.games.add(g);
      s.ok += ok;
      s.total++;
      stats.set(table, s);
    }
  });
  return [...stats.entries()]
    .map(([table, s]) => ({ table, games: s.games.size, attempts: s.total, pct: Math.round((s.ok / s.total) * 100) }))
    .filter((w) => w.attempts >= 8 && w.games >= 2 && w.pct < 80)
    .sort((x, y) => x.pct - y.pct);
}
