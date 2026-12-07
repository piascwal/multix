import { beforeEach, describe, expect, it } from 'vitest';
import { LEVELS, ZONES, adventureStage, companionFor, currentLevel, starsFor } from './levels';
import { loadAdventure, saveAdventure, winLevel } from './progress';

beforeEach(() => localStorage.clear());

const wonUpTo = (n: number) => Array.from({ length: n }, () => 3);

describe('niveaux de l’aventure', () => {
  it('six zones de cinq niveaux, un multimon par zone, tous différents', () => {
    expect(LEVELS).toHaveLength(30);
    expect(new Set(ZONES.map((z) => z.multimonId)).size).toBe(6);
    expect(LEVELS.filter((l) => l.boss)).toHaveLength(6);
  });

  it('monte en difficulté : plus de bonnes réponses, moins de temps', () => {
    for (let i = 1; i < LEVELS.length; i++) {
      const [a, b] = [LEVELS[i - 1]!, LEVELS[i]!];
      if (b.step === 0) expect(b.goal).toBeGreaterThan(LEVELS[i - 5]!.goal);
      else expect(b.goal).toBeGreaterThan(a.goal);
    }
    expect(LEVELS[0]!.timeMs).toBeGreaterThan(LEVELS[LEVELS.length - 1]!.timeMs);
    expect(LEVELS.every((l) => l.tables.every((t) => t >= 2 && t <= 12))).toBe(true);
  });

  it('donne les étoiles selon les erreurs', () => {
    expect([0, 1, 2, 3, 4].map(starsFor)).toEqual([3, 3, 2, 2, 1]);
  });
});

describe('progression', () => {
  it('ouvre le premier niveau pas encore gagné', () => {
    expect(currentLevel([])).toBe(0);
    expect(currentLevel(wonUpTo(7))).toBe(7);
    expect(currentLevel(wonUpTo(30))).toBe(30);
  });

  it('on part seul, on rencontre le multimon de la zone, il évolue jusqu’au boss', () => {
    expect(companionFor([], LEVELS[0]!)).toBeNull();
    expect(adventureStage([], 'germillon')).toBe(-1);
    expect(companionFor(wonUpTo(1), LEVELS[1]!)).toEqual({ multimonId: 'germillon', stage: 0 });
    expect(adventureStage(wonUpTo(3), 'germillon')).toBe(6);
    expect(adventureStage(wonUpTo(5), 'germillon')).toBe(11);
    // début de la zone 2 : le compagnon reste celui de la zone 1 tant que Plouffy n'est pas rencontré
    expect(companionFor(wonUpTo(5), LEVELS[5]!)).toEqual({ multimonId: 'germillon', stage: 11 });
    expect(companionFor(wonUpTo(6), LEVELS[6]!)).toEqual({ multimonId: 'plouffy', stage: 0 });
  });

  it('garde le meilleur nombre d’étoiles et le mode de réponse', () => {
    let p = winLevel(loadAdventure(), 0, 2);
    p = winLevel(p, 0, 1);
    p = winLevel(p, 2, 3);
    saveAdventure({ ...p, answerMode: 'qcm' });
    expect(loadAdventure()).toEqual({ stars: [2, 0, 3], answerMode: 'qcm' });
  });
});
