import { beforeEach, describe, expect, it } from 'vitest';
import { bestStage, chooseMultimon, loadCollection, recordStage } from './collection';
import { POINTS_PER_EVOLUTION, pointsToNext, progressToNext, scoreForStage, stageForScore } from './evolution';
import { MULTIMONS, multimonById } from './roster';

beforeEach(() => localStorage.clear());

describe('évolution', () => {
  it('une nouvelle forme tous les 500 points', () => {
    expect(POINTS_PER_EVOLUTION).toBe(500);
    expect(stageForScore(0, 12)).toBe(0);
    expect(stageForScore(499, 12)).toBe(0);
    expect(stageForScore(500, 12)).toBe(1);
    expect(stageForScore(2750, 12)).toBe(5);
    expect(scoreForStage(5)).toBe(2500);
  });

  it('plafonne à la forme ultime', () => {
    expect(stageForScore(99999, 12)).toBe(11);
    expect(progressToNext(99999, 12)).toBe(1);
    expect(pointsToNext(5500, 12)).toBeNull();
  });

  it('avancée vers la forme suivante', () => {
    expect(progressToNext(750, 12)).toBe(0.5);
    expect(pointsToNext(750, 12)).toBe(250);
    expect(stageForScore(-10, 12)).toBe(0);
  });
});

describe('roster', () => {
  it('6 multimon de types différents, 12 évolutions chacun aux noms uniques', () => {
    expect(MULTIMONS).toHaveLength(6);
    expect(new Set(MULTIMONS.map((m) => m.typeLabel)).size).toBe(6);
    const names = MULTIMONS.flatMap((m) => m.stages);
    expect(new Set(names).size).toBe(names.length);
    for (const m of MULTIMONS) {
      expect(m.stages).toHaveLength(12);
      expect(m.stages[0]).toBe(m.name);
    }
    expect(multimonById('voltik')?.typeLabel).toBe('Foudre');
    expect(multimonById('inconnu')).toBeUndefined();
  });
});

describe('collection', () => {
  it('retient le multimon choisi', () => {
    expect(loadCollection().chosen).toBeNull();
    chooseMultimon('givrou');
    expect(loadCollection().chosen).toBe('givrou');
  });

  it('garde la plus haute évolution et renvoie le record précédent', () => {
    expect(recordStage('braizou', 3)).toBe(-1);
    expect(recordStage('braizou', 1)).toBe(3);
    expect(bestStage(loadCollection(), 'braizou')).toBe(3);
    expect(recordStage('braizou', 5)).toBe(3);
    expect(bestStage(loadCollection(), 'braizou')).toBe(5);
    expect(bestStage(loadCollection(), 'nebulo')).toBe(-1);
  });

  it('résiste à un stockage corrompu', () => {
    localStorage.setItem('multifusion_multimon', '{pas du json');
    expect(loadCollection()).toEqual({ chosen: null, best: {} });
  });
});
