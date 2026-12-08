import { beforeEach, describe, expect, it } from 'vitest';
import { LEVELS, ZONES, adventureStage, companionFor, currentLevel, starsFor, zoneCleared, zoneTables } from './levels';
import { loadAdventure, saveAdventure, winLevel } from './progress';

beforeEach(() => localStorage.clear());

const wonUpTo = (n: number) => Array.from({ length: n }, () => 3);

describe('niveaux de l’aventure', () => {
  it('six zones de douze niveaux (un par évolution), un multimon par zone, tous différents', () => {
    expect(LEVELS).toHaveLength(72);
    expect(new Set(ZONES.map((z) => z.multimonId)).size).toBe(6);
    expect(LEVELS.filter((l) => l.boss)).toHaveLength(6);
  });

  it('monte en difficulté : plus de bonnes réponses, moins de temps', () => {
    const normal = LEVELS.filter((l) => !l.boss);
    for (let i = 1; i < normal.length; i++) {
      expect(normal[i]!.goal).toBeGreaterThanOrEqual(normal[i - 1]!.goal);
      expect(normal[i]!.timeMs).toBeLessThanOrEqual(normal[i - 1]!.timeMs);
    }
    expect(LEVELS[LEVELS.length - 1]!.goal).toBeGreaterThan(LEVELS[11]!.goal);
    expect(LEVELS[0]!.timeMs).toBeGreaterThan(LEVELS[LEVELS.length - 1]!.timeMs);
    expect(LEVELS.every((l) => l.tables.every((t) => t >= 2 && t <= 12))).toBe(true);
  });

  it('donne les étoiles selon les erreurs', () => {
    expect([0, 1, 2, 3, 4].map(starsFor)).toEqual([3, 3, 2, 2, 1]);
  });
});

describe('tables de chaque zone', () => {
  const alone = (t: number) => LEVELS.filter((l) => l.tables.length === 1 && l.tables[0] === t).length;

  it('fait découvrir chaque table seule avant de la mélanger', () => {
    for (let t = 2; t <= 12; t++) {
      const first = LEVELS.find((l) => l.tables.includes(t))!;
      expect(first.tables).toEqual([t]);
    }
  });

  it('ne repropose pas seules les tables simples', () => {
    for (const t of [2, 3, 4, 5, 10, 11]) expect(alone(t)).toBe(1);
  });

  it('va des tables simples aux plus dures, jusqu’à toutes au boss final', () => {
    expect(zoneTables(0)[0]).toEqual([10]);
    expect(zoneTables(3)[0]).toEqual([7]);
    expect(LEVELS[LEVELS.length - 1]!.tables).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(LEVELS.every((l) => new Set(l.tables).size === l.tables.length)).toBe(true);
  });
});

describe('progression', () => {
  it('ouvre le premier niveau pas encore gagné', () => {
    expect(currentLevel([])).toBe(0);
    expect(currentLevel(wonUpTo(7))).toBe(7);
    expect(currentLevel(wonUpTo(72))).toBe(72);
  });

  it('on part seul, on rencontre le multimon de la zone, il évolue jusqu’au boss', () => {
    expect(companionFor([], LEVELS[0]!)).toBeNull();
    expect(adventureStage([], 'germillon')).toBe(-1);
    expect(companionFor(wonUpTo(1), LEVELS[1]!)).toEqual({ multimonId: 'germillon', stage: 0 });
    // une seule évolution par niveau gagné
    expect(adventureStage(wonUpTo(3), 'germillon')).toBe(2);
    expect(adventureStage(wonUpTo(12), 'germillon')).toBe(11);
    // début de la zone 2 : le compagnon reste celui de la zone 1 tant que Plouffy n'est pas rencontré
    expect(companionFor(wonUpTo(12), LEVELS[12]!)).toEqual({ multimonId: 'germillon', stage: 11 });
    expect(companionFor(wonUpTo(13), LEVELS[13]!)).toEqual({ multimonId: 'plouffy', stage: 0 });
  });

  it('garde le meilleur nombre d’étoiles et le mode de réponse', () => {
    let p = winLevel(loadAdventure(), 0, 2);
    p = winLevel(p, 0, 1);
    p = winLevel(p, 2, 3);
    saveAdventure({ ...p, answerMode: 'qcm' });
    expect(loadAdventure()).toEqual({ stars: [2, 0, 3], answerMode: 'qcm' });
  });
});

describe('zoneCleared', () => {
  it('donne le badge de la zone quand son boss est vaincu', () => {
    const stars = Array<number>(11).fill(3);
    expect(zoneCleared(stars, 0)).toBe(false);
    stars[11] = 1;
    expect(zoneCleared(stars, 0)).toBe(true);
    expect(zoneCleared(stars, 1)).toBe(false);
  });
});
