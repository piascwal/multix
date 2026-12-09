import { beforeEach, describe, expect, it } from 'vitest';
import { recordStage } from './collection';
import {
  DAY_MS,
  DEFAULT_DECAY,
  HOUR_MS,
  decayedXp,
  dojoStatus,
  hoursPerStage,
  loadDojo,
  markSeen,
  moodLabel,
  recordDojoGame,
  resetDojo,
} from './dojo';

beforeEach(() => localStorage.clear());

const T0 = Date.UTC(2026, 11, 7);
const settings = DEFAULT_DECAY;

describe('dojo : évolutions gardées', () => {
  it('reprend la plus haute évolution découverte avant le dojo', () => {
    recordStage('braizou', 4);
    const state = loadDojo(T0);
    expect(dojoStatus(state, 'braizou', T0, settings).stage).toBe(4);
    expect(dojoStatus(state, 'plouffy', T0, settings).stage).toBe(0);
  });

  it('additionne les points d’une partie à l’autre', () => {
    loadDojo(T0);
    expect(recordDojoGame('braizou', 1600, T0, settings)).toEqual({ before: 0, after: 1600, from: 0, to: 3 });
    expect(recordDojoGame('braizou', 1500, T0 + DAY_MS / 2, settings)).toMatchObject({ before: 1600, after: 3100, from: 3, to: 6 });
    // 15 heures plus tard, il a perdu une évolution avant la partie
    expect(recordDojoGame('braizou', 0, T0 + DAY_MS / 2 + 15 * HOUR_MS, settings).before).toBe(2600);
  });

  it('double les points pendant un niveau bonus', () => {
    loadDojo(T0);
    expect(recordDojoGame('givrou', 600, T0, settings, 2).after).toBe(1200);
  });

  it('plafonne le gain d’un niveau bonus à deux évolutions', () => {
    loadDojo(T0);
    expect(recordDojoGame('voltik', 1788, T0, settings, 2, 1000)).toMatchObject({ before: 0, after: 1000, to: 2 });
  });
});

describe('dojo : régression', () => {
  const H = HOUR_MS;
  const entry = { xp: 5500, last: T0, seen: 11 };

  it('répartit les 12 évolutions sur la durée réglée, en heures arrondies', () => {
    expect(hoursPerStage(settings)).toBe(14);
    expect(hoursPerStage({ daysToBaby: 5 })).toBe(10);
    expect(hoursPerStage({ daysToBaby: 3 })).toBe(6);
  });

  it('perd une évolution toutes les 14 heures, et redevient bébé avant 7 jours', () => {
    expect(decayedXp(entry, T0 + 13 * H, settings)).toBe(5500);
    expect(decayedXp(entry, T0 + 14 * H, settings)).toBe(5000);
    expect(decayedXp(entry, T0 + 3 * DAY_MS, settings)).toBe(5500 - 5 * 500);
    expect(decayedXp(entry, T0 + 7 * DAY_MS, settings)).toBe(0);
  });

  it('ne compte pas les points au-delà de la forme ultime pour retarder la régression', () => {
    expect(decayedXp({ ...entry, xp: 9000 }, T0 + 14 * H, settings)).toBe(5000);
    expect(decayedXp({ ...entry, xp: 9000 }, T0 + H, settings)).toBe(9000);
  });

  it('suit le réglage (jamais, ou plus vite)', () => {
    expect(decayedXp(entry, T0 + 30 * DAY_MS, { daysToBaby: 0 })).toBe(5500);
    expect(decayedXp(entry, T0 + 12 * H, { daysToBaby: 3 })).toBe(4500);
  });

  it('indique la forme et la régression depuis la dernière visite', () => {
    const state = { braizou: entry };
    const fit = dojoStatus(state, 'braizou', T0 + 10 * H, settings);
    expect(fit).toMatchObject({ mood: 'fit', hoursToNextDrop: 4, lostSinceSeen: 0 });
    expect(moodLabel(fit)).toBe('En forme');
    const tired = dojoStatus(state, 'braizou', T0 + 30 * H, settings);
    expect(tired).toMatchObject({ mood: 'tired', stage: 9, lostSinceSeen: 2 });
    expect(moodLabel(tired)).toBe('Joue vite !');
    expect(dojoStatus(state, 'braizou', T0 + 4 * DAY_MS, settings)).toMatchObject({ mood: 'fading', stage: 5 });
    expect(moodLabel(dojoStatus(state, 'braizou', T0 + 8 * DAY_MS, settings))).toBe('Il t’attend');
  });

  it('ne réannonce pas une régression déjà vue', () => {
    localStorage.setItem('multifusion_dojo', JSON.stringify({ braizou: entry }));
    const now = T0 + 3 * DAY_MS;
    const seen = markSeen(loadDojo(now), now, settings);
    expect(dojoStatus(seen, 'braizou', now, settings).lostSinceSeen).toBe(0);
  });

  it('remet tous les multimon en bébé', () => {
    loadDojo(T0);
    recordDojoGame('braizou', 3000, T0, settings);
    resetDojo(T0 + H);
    expect(dojoStatus(loadDojo(T0 + H), 'braizou', T0 + H, settings).stage).toBe(0);
  });
});
