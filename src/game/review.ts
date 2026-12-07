// Bilan de fin de partie : à partir de chaque réponse donnée (table, temps, juste ou non, valeur donnée),
// repère les tables à travailler (erreurs, hésitations), les calculs ratés et les confusions, la baisse en
// fin de partie, et les points forts. Logique pure : l'affichage est dans components/ReviewPanel.

export interface AnswerRecord {
  table: number;
  multiplier: number;
  correct: boolean;
  timeMs: number;
  /** Valeur donnée quand la réponse est fausse (null si inconnue). */
  given: number | null;
}

export interface TableStats {
  table: number;
  attempts: number;
  errors: number;
  /** Temps moyen des bonnes réponses (ms), null s'il n'y en a pas. */
  avgMs: number | null;
  /** Chaque réponse de cette table, dans l'ordre : juste ou fausse. */
  results: boolean[];
}

export interface MissedFact {
  a: number;
  b: number;
  result: number;
  misses: number;
  /** Réponse donnée qui correspond à un calcul voisin (ex. 48 = 6 × 8 pour 7 × 8). */
  confusedWith: { value: number; a: number; b: number } | null;
}

export type ReviewReason = 'errors' | 'slow' | 'both';

export interface WeakTable extends TableStats {
  reason: ReviewReason;
  /** Combien de fois plus lent que la table la plus rapide (1 = aussi rapide). */
  slowerBy: number | null;
}

export interface Review {
  tables: TableStats[];
  weak: WeakTable[];
  strengths: number[];
  /** Table la plus rapide (référence pour comparer les temps), avec au moins 2 bonnes réponses. */
  fastest: TableStats | null;
  missed: MissedFact[];
  /** Précision qui chute nettement en seconde moitié de partie. */
  fatigue: { firstPct: number; secondPct: number } | null;
}

/** Une table est jugée sur au moins ce nombre de questions. */
const MIN_ATTEMPTS = 2;
/** Hésitation : au moins ce rapport avec le temps moyen du joueur, et au moins ce temps. */
const SLOW_RATIO = 1.5;
const SLOW_MIN_MS = 2500;

const average = (values: number[]) => (values.length ? values.reduce((s, v) => s + v, 0) / values.length : null);
const pct = (ok: number, total: number) => (total ? Math.round((ok / total) * 100) : 0);

/**
 * Statistiques par table, en raisonnant par calcul : 3 × 7 et 7 × 3 sont le même calcul, qui compte pour la
 * table de 3 et pour celle de 7 dès que les deux sont jouées dans la partie.
 */
export function tableStats(answers: readonly AnswerRecord[]): TableStats[] {
  const played = new Set(answers.map((a) => a.table));
  const byTable = new Map<number, AnswerRecord[]>();
  for (const a of answers) {
    for (const t of new Set([a.table, a.multiplier])) {
      if (played.has(t)) byTable.set(t, [...(byTable.get(t) ?? []), a]);
    }
  }
  return [...byTable.entries()]
    .map(([table, list]) => ({
      table,
      attempts: list.length,
      errors: list.filter((a) => !a.correct).length,
      avgMs: average(list.filter((a) => a.correct).map((a) => a.timeMs)),
      results: list.map((a) => a.correct),
    }))
    .sort((x, y) => x.table - y.table);
}

/** Calcul voisin qui donne cette valeur : une table ou un multiplicateur d'écart. */
function neighbourFact(a: number, b: number, value: number): MissedFact['confusedWith'] {
  const candidates: [number, number][] = [
    [a, b - 1],
    [a, b + 1],
    [a - 1, b],
    [a + 1, b],
  ];
  const hit = candidates.find(([x, y]) => x > 0 && y > 0 && x * y === value);
  return hit ? { value, a: hit[0], b: hit[1] } : null;
}

function missedFacts(answers: readonly AnswerRecord[]): MissedFact[] {
  const facts = new Map<string, MissedFact>();
  for (const ans of answers) {
    if (ans.correct) continue;
    const [a, b] = ans.table <= ans.multiplier ? [ans.table, ans.multiplier] : [ans.multiplier, ans.table];
    const key = `${a}x${b}`;
    const fact = facts.get(key) ?? { a: ans.table, b: ans.multiplier, result: ans.table * ans.multiplier, misses: 0, confusedWith: null };
    fact.misses++;
    if (ans.given !== null && !fact.confusedWith) fact.confusedWith = neighbourFact(ans.table, ans.multiplier, ans.given);
    facts.set(key, fact);
  }
  return [...facts.values()].sort((x, y) => y.misses - x.misses).slice(0, 4);
}

function fatigueOf(answers: readonly AnswerRecord[]): Review['fatigue'] {
  if (answers.length < 12) return null;
  const half = Math.floor(answers.length / 2);
  const first = answers.slice(0, half);
  const second = answers.slice(half);
  const firstPct = pct(first.filter((a) => a.correct).length, first.length);
  const secondPct = pct(second.filter((a) => a.correct).length, second.length);
  return firstPct - secondPct >= 25 ? { firstPct, secondPct } : null;
}

export function analyzeAnswers(answers: readonly AnswerRecord[]): Review {
  const tables = tableStats(answers);
  const overallMs = average(answers.filter((a) => a.correct).map((a) => a.timeMs));
  const timed = tables.filter((t) => t.avgMs !== null && t.attempts - t.errors >= MIN_ATTEMPTS);
  const fastest = timed.length ? timed.reduce((best, t) => (t.avgMs! < best.avgMs! ? t : best)) : null;

  const weak: WeakTable[] = [];
  for (const t of tables) {
    const errorRate = t.errors / t.attempts;
    const manyErrors = t.errors >= 2 || (t.attempts >= MIN_ATTEMPTS && t.errors >= 1 && errorRate >= 1 / 3);
    const slow =
      overallMs !== null && t.avgMs !== null && t.attempts >= MIN_ATTEMPTS && t.avgMs >= SLOW_MIN_MS && t.avgMs >= overallMs * SLOW_RATIO;
    if (!manyErrors && !slow) continue;
    const slowerBy = fastest && t.avgMs !== null && t.table !== fastest.table ? t.avgMs / fastest.avgMs! : null;
    weak.push({ ...t, reason: manyErrors && slow ? 'both' : manyErrors ? 'errors' : 'slow', slowerBy });
  }
  // les erreurs pèsent plus que la lenteur
  const severity = (w: WeakTable) => w.errors * 3 + (w.errors / w.attempts) * 3 + (w.reason !== 'errors' ? 2 : 0);
  weak.sort((x, y) => severity(y) - severity(x));

  const strengths = tables
    .filter((t) => t.attempts >= 3 && t.errors === 0 && (overallMs === null || (t.avgMs ?? Infinity) <= overallMs))
    .map((t) => t.table);

  return { tables, weak: weak.slice(0, 3), strengths, fastest, missed: missedFacts(answers), fatigue: fatigueOf(answers) };
}
