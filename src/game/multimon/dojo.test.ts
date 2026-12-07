import { beforeEach, describe, expect, it } from 'vitest';
import { recordStage } from './collection';
import { DAY_MS, DEFAULT_DECAY, decayedXp, dojoStatus, loadDecaySettings, loadDojo, markSeen, moodLabel, recordDojoGame } from './dojo';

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
    // le lendemain, il a un peu baissé avant la partie (1/7 de ses points)
    expect(recordDojoGame('braizou', 0, T0 + 1.6 * DAY_MS, settings).before).toBe(2657);
  });

  it('double les points pendant un niveau bonus', () => {
    loadDojo(T0);
    expect(recordDojoGame('givrou', 600, T0, settings, 2).after).toBe(1200);
  });
});

describe('dojo : régression', () => {
  const entry = { xp: 5600, last: T0, seen: 11 };

  it('ne perd rien le jour même', () => {
    expect(decayedXp(entry, T0 + 0.9 * DAY_MS, settings)).toBe(5600);
  });

  it('baisse chaque jour et redevient bébé en une semaine', () => {
    expect(decayedXp(entry, T0 + 1 * DAY_MS, settings)).toBe(4800);
    expect(decayedXp(entry, T0 + 3.5 * DAY_MS, settings)).toBe(3200);
    expect(decayedXp(entry, T0 + 7 * DAY_MS, settings)).toBe(0);
    expect(decayedXp(entry, T0 + 30 * DAY_MS, settings)).toBe(0);
  });

  it('suit le réglage (jamais, ou plus vite)', () => {
    expect(decayedXp(entry, T0 + 30 * DAY_MS, { daysToBaby: 0 })).toBe(5600);
    expect(decayedXp(entry, T0 + 2 * DAY_MS, { daysToBaby: 4 })).toBe(2800);
  });

  it('indique la forme et la régression depuis la dernière visite', () => {
    const state = { braizou: entry };
    const fit = dojoStatus(state, 'braizou', T0 + DAY_MS / 2, settings);
    expect(fit).toMatchObject({ mood: 'fit', daysLeft: 7, lostSinceSeen: 0, energy: 1 });
    expect(moodLabel(fit)).toBe('En forme');
    const tired = dojoStatus(state, 'braizou', T0 + 1.5 * DAY_MS, settings);
    expect(tired).toMatchObject({ mood: 'tired', stage: 9, lostSinceSeen: 2, daysLeft: 6 });
    expect(moodLabel(tired)).toBe('Joue vite !');
    const fading = dojoStatus(state, 'braizou', T0 + 4 * DAY_MS, settings);
    expect(fading).toMatchObject({ mood: 'fading', stage: 4, daysLeft: 3 });
    expect(moodLabel(dojoStatus(state, 'braizou', T0 + 8 * DAY_MS, settings))).toBe('Il t’attend');
  });

  it('ne réannonce pas une régression déjà vue', () => {
    localStorage.setItem('multifusion_dojo', JSON.stringify({ braizou: entry }));
    const now = T0 + 3 * DAY_MS;
    const seen = markSeen(loadDojo(now), now, settings);
    expect(dojoStatus(seen, 'braizou', now, settings).lostSinceSeen).toBe(0);
  });

  it('ignore l’ancien réglage enregistré et repart sur une semaine', () => {
    localStorage.setItem('multifusion_dojo_settings', JSON.stringify({ graceDays: 3, stagesPerDay: 1 }));
    expect(loadDecaySettings()).toEqual({ daysToBaby: 7 });
  });
});
