import { beforeEach, describe, expect, it } from 'vitest';
import { analyzeAnswers, type AnswerRecord } from './review';
import { lastingWeaknesses, pushGame } from './reviewHistory';
import { reviewLines, seconds, tableToTrain } from './reviewText';

const ok = (table: number, multiplier: number, timeMs = 1500): AnswerRecord => ({ table, multiplier, correct: true, timeMs, given: null });
const ko = (table: number, multiplier: number, given: number | null = null): AnswerRecord => ({ table, multiplier, correct: false, timeMs: 4000, given });

beforeEach(() => localStorage.clear());

describe('analyse de la partie', () => {
  it('repère la table aux erreurs et le calcul confondu avec un voisin', () => {
    const review = analyzeAnswers([ok(2, 3), ok(2, 5), ok(2, 7), ko(7, 8, 48), ok(7, 3), ko(7, 6, 40), ok(5, 4), ok(5, 6), ok(5, 9)]);
    // 2 × 7 compte aussi pour la table de 7 : c'est le même calcul que 7 × 2
    expect(review.weak[0]).toMatchObject({ table: 7, reason: 'errors', errors: 2, attempts: 4 });
    expect(review.missed[0]).toMatchObject({ a: 7, b: 8, result: 56, confusedWith: { value: 48, a: 6, b: 8 } });
    expect(review.missed[1]?.confusedWith).toBeNull();
    expect(review.strengths).toEqual([2, 5]);
  });

  it('repère une table juste mais lente, comparée à la plus rapide', () => {
    const review = analyzeAnswers([ok(5, 2, 1200), ok(5, 3, 1300), ok(5, 4, 1100), ok(8, 7, 5200), ok(8, 6, 4800), ok(8, 9, 5000)]);
    expect(review.fastest?.table).toBe(5);
    expect(review.weak).toHaveLength(1);
    expect(review.weak[0]).toMatchObject({ table: 8, reason: 'slow' });
    const [line] = reviewLines(review, []);
    expect(line?.text).toBe('Table de 8 : juste, mais tu hésites : tu mets 5,0 s en moyenne, 3,8 s de plus que sur la table de 5 que tu connais mieux.');
  });

  it('classe les erreurs avant les hésitations', () => {
    const review = analyzeAnswers([ok(2, 2, 300), ok(2, 3, 300), ok(8, 2, 3100), ok(8, 3, 3100), ko(7, 9, 56), ko(7, 8, 49), ok(9, 2), ko(9, 7, 77), ok(9, 3)]);
    // 7 × 9 raté compte aussi pour la table de 9 (2 erreurs), 7 × 8 pour la table de 8, et 9 × 7 pour la table de 7
    expect(review.weak.map((w) => w.table)).toEqual([7, 9, 8]);
    expect(tableToTrain(review, [])).toBe(7);
    expect(reviewLines(review, [])[0]?.text).toBe('Table de 7 : 3 erreurs sur 3. C’est la table à réviser en premier.');
  });

  it('signale une baisse de précision en fin de partie', () => {
    const answers = [...Array.from({ length: 8 }, (_, i) => ok(3, i + 2)), ...Array.from({ length: 8 }, (_, i) => (i % 2 ? ok(4, i + 2) : ko(4, i + 2)))];
    expect(analyzeAnswers(answers).fatigue).toEqual({ firstPct: 100, secondPct: 50 });
    expect(analyzeAnswers(answers.slice(0, 10)).fatigue).toBeNull();
  });

  it('dit que tout est bon quand il n’y a rien à travailler', () => {
    const review = analyzeAnswers([ok(3, 2), ok(3, 4), ok(6, 2), ok(6, 3)]);
    const lines = reviewLines(review, []);
    expect(lines[0]).toEqual({ tone: 'good', text: 'Rien à retravailler, tout est bon ! Ta table la plus rapide : la 3, en 1,5 s.' });
    expect(tableToTrain(review, [])).toBeNull();
  });

  it('propose de réviser la table la plus fragile', () => {
    const review = analyzeAnswers([ko(9, 7), ko(9, 8), ok(9, 2), ok(4, 4)]);
    expect(tableToTrain(review, [])).toBe(9);
    expect(reviewLines(review, [])[0]?.text).toBe('Table de 9 : 2 erreurs sur 3. C’est la table à réviser en premier.');
  });

  it('formate les secondes à la française', () => {
    expect(seconds(4250)).toBe('4,3 s');
  });
});

describe('raisonnement par calcul', () => {
  it('regroupe 3 × 7 et 7 × 3 en un seul calcul raté', () => {
    const review = analyzeAnswers([ko(3, 7, 24), ko(7, 3, 20), ok(3, 2), ok(7, 2)]);
    expect(review.missed).toHaveLength(1);
    expect(review.missed[0]).toMatchObject({ misses: 2, result: 21 });
  });

  it('ne compte pas un facteur pour une table qui n’est pas jouée', () => {
    const tables = analyzeAnswers([ok(7, 3), ok(7, 4)]).tables;
    expect(tables.map((t) => t.table)).toEqual([7]);
    expect(tables[0]?.results).toEqual([true, true]);
  });
});

describe('historique des parties', () => {
  it('retrouve une table qui reste fragile d’une partie à l’autre', () => {
    const game = [ko(7, 8), ko(7, 6), ok(7, 2), ok(7, 3), ok(3, 3)];
    expect(pushGame(game)).toEqual([]);
    const previous = pushGame(game);
    expect(previous).toHaveLength(1);
    const lasting = lastingWeaknesses(pushGame(game));
    expect(lasting).toEqual([{ table: 7, games: 2, attempts: 8, pct: 50 }]);
    expect(reviewLines(analyzeAnswers([ok(2, 2)]), lasting).some((l) => l.tone === 'lasting')).toBe(true);
  });
});
