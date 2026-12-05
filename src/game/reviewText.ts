// Phrases du bilan de fin de partie, à partir de l'analyse (review.ts) et de l'historique.
import type { Review, WeakTable } from './review';
import type { LastingWeakness } from './reviewHistory';

export type ReviewTone = 'focus' | 'slow' | 'lasting' | 'fatigue' | 'strength' | 'good';

export interface ReviewLine {
  tone: ReviewTone;
  text: string;
}

/** Secondes à la française : 4,2 s. */
export const seconds = (ms: number) => `${(ms / 1000).toFixed(1).replace('.', ',')} s`;

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;

function listTables(tables: number[]): string {
  if (tables.length === 1) return `la table de ${tables[0]}`;
  return `les tables de ${tables.slice(0, -1).join(', ')} et ${tables[tables.length - 1]}`;
}

function weakLine(w: WeakTable, review: Review, first: boolean): ReviewLine {
  const ref = review.fastest && review.fastest.table !== w.table ? review.fastest : null;
  const time =
    w.avgMs === null
      ? ''
      : ref
        ? `tu mets ${seconds(w.avgMs)} en moyenne, ${seconds(w.avgMs - ref.avgMs!)} de plus que sur la table de ${ref.table} que tu connais mieux`
        : `tu mets ${seconds(w.avgMs)} en moyenne`;
  const errors = `${plural(w.errors, 'erreur')} sur ${w.attempts}`;
  if (w.reason === 'slow') return { tone: 'slow', text: `Table de ${w.table} : juste, mais tu hésites : ${time}.` };
  const detail = w.reason === 'both' && time ? `${errors}, et ${time}` : errors;
  return { tone: 'focus', text: `Table de ${w.table} : ${detail}.${first ? ' C’est la table à réviser en premier.' : ''}` };
}

export function reviewLines(review: Review, lasting: readonly LastingWeakness[]): ReviewLine[] {
  const firstFocus = review.weak.find((w) => w.reason !== 'slow');
  const lines: ReviewLine[] = review.weak.map((w) => weakLine(w, review, w === firstFocus));

  const known = new Set(review.weak.map((w) => w.table));
  for (const l of lasting.slice(0, 2)) {
    lines.push({
      tone: 'lasting',
      text: known.has(l.table)
        ? `La table de ${l.table} revient souvent dans tes erreurs : ${l.pct} % de réussite sur tes dernières parties.`
        : `Sur tes dernières parties, la table de ${l.table} reste fragile : ${l.pct} % de réussite. Pense à la réviser.`,
    });
  }

  if (review.fatigue)
    lines.push({
      tone: 'fatigue',
      text: `Tu fais plus d’erreurs en fin de partie (${review.fatigue.firstPct} % de réussite au début, ${review.fatigue.secondPct} % à la fin) : garde ta concentration jusqu’au bout.`,
    });

  if (review.strengths.length)
    lines.push({ tone: 'strength', text: `Points forts : ${listTables(review.strengths)}, sans faute et rapide${review.strengths.length > 1 ? 's' : ''}.` });

  if (!review.weak.length && !review.missed.length && !lasting.length && review.tables.length) {
    const fast = review.fastest;
    lines.unshift({
      tone: 'good',
      text: `Rien à retravailler, tout est bon !${fast ? ` Ta table la plus rapide : la ${fast.table}, en ${seconds(fast.avgMs!)}.` : ''}`,
    });
  }
  return lines;
}

/** Table à proposer en révision : la plus fragile de la partie, sinon de l'historique. */
export function tableToTrain(review: Review, lasting: readonly LastingWeakness[]): number | null {
  return review.weak.find((w) => w.reason !== 'slow')?.table ?? lasting[0]?.table ?? review.weak[0]?.table ?? null;
}
