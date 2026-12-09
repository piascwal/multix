import { describe, expect, it } from 'vitest';
import { bonusGoal, bonusQuestions, factsToTrain, tablesOf } from './facts';
import type { AnswerRecord } from './review';

const ok = (table: number, multiplier: number, timeMs = 1500): AnswerRecord => ({ table, multiplier, correct: true, timeMs, given: null });
const ko = (table: number, multiplier: number): AnswerRecord => ({ table, multiplier, correct: false, timeMs: 4000, given: null });

describe('calculs à travailler', () => {
  it('raisonne par calcul : 7 × 3 et 3 × 7 ne font qu’un', () => {
    const facts = factsToTrain([ko(7, 3), ko(3, 7), ko(8, 6), ok(2, 2), ok(2, 3), ok(2, 4), ok(2, 5)]);
    expect(facts).toEqual([
      { a: 3, b: 7 },
      { a: 6, b: 8 },
    ]);
  });

  it('ajoute les hésitations après les erreurs', () => {
    const facts = factsToTrain([ok(2, 2, 1000), ok(2, 3, 1000), ok(2, 4, 1000), ok(9, 7, 6000), ko(4, 6)]);
    expect(facts).toEqual([
      { a: 4, b: 6 },
      { a: 7, b: 9 },
    ]);
  });

  it('reprend un calcul raté plusieurs fois sur les parties précédentes', () => {
    const previous: [number, number, number][][] = [[[8, 7, 0]], [[7, 8, 0], [2, 2, 1]]];
    expect(factsToTrain([ok(2, 2)], previous)).toEqual([{ a: 7, b: 8 }]);
    expect(factsToTrain([ok(2, 2)], [[[8, 7, 0]]])).toEqual([]);
  });

  it('pose chaque calcul dans les deux sens et cite les deux tables', () => {
    expect(bonusQuestions([{ a: 3, b: 7 }, { a: 6, b: 6 }])).toEqual([
      { table: 3, multiplier: 7 },
      { table: 7, multiplier: 3 },
      { table: 6, multiplier: 6 },
    ]);
    expect(tablesOf([{ a: 3, b: 7 }, { a: 1, b: 7 }])).toEqual([3, 7]);
  });
});

describe('fin du niveau bonus', () => {
  it('finit après deux passages sur ses questions, entre 8 et 20 bonnes réponses', () => {
    // 4 × 6 et 6 × 6 : trois questions (4 × 6, 6 × 4, 6 × 6)
    expect(bonusGoal([{ a: 4, b: 6 }, { a: 6, b: 6 }])).toBe(8);
    expect(bonusGoal([{ a: 3, b: 7 }, { a: 4, b: 8 }, { a: 6, b: 9 }, { a: 7, b: 8 }])).toBe(16);
    const six = [3, 4, 5, 6, 7, 8].map((a) => ({ a, b: 9 }));
    expect(bonusGoal(six)).toBe(20);
  });
});
