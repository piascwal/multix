import { beforeEach, describe, expect, it } from 'vitest';
import { recordStage } from './collection';
import { DAY_MS, DEFAULT_DECAY, decayedXp, dojoStatus, loadDojo, markSeen, moodLabel, recordDojoGame } from './dojo';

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
    expect(recordDojoGame('braizou', 1500, T0 + DAY_MS, settings)).toMatchObject({ before: 1600, after: 3100, from: 3, to: 6 });
  });

  it('double les points pendant un niveau bonus', () => {
    loadDojo(T0);
    expect(recordDojoGame('givrou', 600, T0, settings, 2).after).toBe(1200);
  });
});

describe('dojo : régression', () => {
  const entry = { xp: 5500, last: T0, seen: 11 };

  it('ne perd rien pendant le délai de grâce', () => {
    expect(decayedXp(entry, T0 + 3 * DAY_MS, settings)).toBe(5500);
  });

  it('perd une évolution par jour ensuite, jusqu’au bébé', () => {
    expect(decayedXp(entry, T0 + 5 * DAY_MS, settings)).toBe(4500);
    expect(decayedXp(entry, T0 + 30 * DAY_MS, settings)).toBe(0);
  });

  it('suit le réglage (jamais, ou plus vite)', () => {
    expect(decayedXp(entry, T0 + 30 * DAY_MS, { graceDays: 3, stagesPerDay: 0 })).toBe(5500);
    expect(decayedXp(entry, T0 + 4 * DAY_MS, { graceDays: 1, stagesPerDay: 2 })).toBe(2500);
  });

  it('indique la forme et la régression depuis la dernière visite', () => {
    const state = { braizou: entry };
    const fit = dojoStatus(state, 'braizou', T0 + DAY_MS / 2, settings);
    expect(fit).toMatchObject({ mood: 'fit', daysLeft: 3, lostSinceSeen: 0 });
    expect(moodLabel(fit)).toBe('En forme');
    expect(dojoStatus(state, 'braizou', T0 + 2.5 * DAY_MS, settings).mood).toBe('tired');
    const fading = dojoStatus(state, 'braizou', T0 + 6 * DAY_MS, settings);
    expect(fading).toMatchObject({ mood: 'fading', stage: 8, lostSinceSeen: 3, daysLeft: 0 });
  });

  it('ne réannonce pas une régression déjà vue', () => {
    localStorage.setItem('multifusion_dojo', JSON.stringify({ braizou: entry }));
    const now = T0 + 6 * DAY_MS;
    const seen = markSeen(loadDojo(now), now, settings);
    expect(dojoStatus(seen, 'braizou', now, settings).lostSinceSeen).toBe(0);
  });
});
