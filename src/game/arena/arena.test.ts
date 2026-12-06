import { describe, expect, it } from 'vitest';
import { afterAnswer, clockIsOver, clockRanking, drain, drainRate, WRONG_PENALTY_MS } from './clock';
import {
  applyHit,
  applyMiss,
  attackDamage,
  combatIsOver,
  combatRanking,
  createFighter,
  MAX_DAMAGE,
  MIN_DAMAGE,
  MISS_DAMAGE,
  pickTarget,
  speedDamage,
} from './combat';
import { DEFAULT_SETTINGS, LENGTH_CHOICES, lengthLabel, parseSettings, withMode } from './settings';

describe('réglages du duel', () => {
  it('valide mode et longueur reçus du réseau', () => {
    expect(parseSettings({ mode: 'combat', length: 100 })).toEqual({ mode: 'combat', length: 100 });
    expect(parseSettings({ mode: 'race', length: 20 })).toEqual({ mode: 'race', length: 20 });
    expect(parseSettings({ mode: 'combat', length: 99 })).toBeNull();
    expect(parseSettings({ mode: 'fly', length: 10 })).toBeNull();
    expect(parseSettings(null)).toBeNull();
  });

  it('change de mode avec une longueur valable', () => {
    const s = withMode(DEFAULT_SETTINGS, 'timeattack');
    expect(LENGTH_CHOICES.timeattack).toContain(s.length);
    expect(withMode(s, 'timeattack')).toBe(s);
  });

  it('libellés courts', () => {
    expect(lengthLabel('race', 30)).toBe('30 pts');
    expect(lengthLabel('timeattack', 30)).toBe('30 s');
    expect(lengthLabel('timeattack', 120)).toBe('2 min');
    expect(lengthLabel('combat', 160)).toBe('160 PV');
  });
});

describe('compteur du Time Attack en duel', () => {
  it('fond de plus en plus vite', () => {
    expect(drainRate(0)).toBe(1);
    expect(drainRate(19_999)).toBe(1);
    expect(drainRate(40_000)).toBeCloseTo(1.3);
    expect(drain(10_000, 0, 1000)).toBe(9000);
    expect(drain(500, 0, 1000)).toBe(0);
  });

  it('bonus et pénalité comme en solo', () => {
    expect(afterAnswer(10_000, true, 2000)).toBe(12_000);
    expect(afterAnswer(10_000, true, 6000)).toBe(11_000);
    expect(afterAnswer(10_000, false, 1000)).toBe(10_000 - WRONG_PENALTY_MS);
    expect(afterAnswer(1000, false, 1000)).toBe(0);
  });

  it('classe les survivants puis les éliminés, du dernier tombé au premier', () => {
    const players = [
      { leftMs: 0, correct: 9, outAtMs: 30_000 },
      { leftMs: 5000, correct: 4, outAtMs: null },
      { leftMs: 0, correct: 2, outAtMs: 50_000 },
      { leftMs: 8000, correct: 1, outAtMs: null },
    ];
    expect(clockRanking(players)).toEqual([3, 1, 2, 0]);
    expect(clockIsOver(players)).toBe(false);
    expect(clockIsOver(players.map((p, i) => (i === 3 ? p : { ...p, leftMs: 0, outAtMs: 1 })))).toBe(true);
  });
});

describe('combat de multimon', () => {
  it('une réponse rapide fait plus mal', () => {
    expect(speedDamage(500)).toBe(MAX_DAMAGE);
    expect(speedDamage(60_000)).toBe(MIN_DAMAGE);
    expect(speedDamage(3000)).toBeGreaterThan(speedDamage(5000));
  });

  it('bonus de type et d’évolution', () => {
    const feu = createFighter('braizou', 0, 100);
    const plante = createFighter('germillon', 0, 100);
    const eau = createFighter('plouffy', 0, 100);
    expect(attackDamage(feu, plante, 500)).toEqual({ damage: 25, strong: true });
    expect(attackDamage(feu, eau, 500)).toEqual({ damage: 20, strong: false });
    expect(attackDamage(createFighter('braizou', 10, 100), eau, 500).damage).toBe(24);
  });

  it('attaque l’adversaire le plus en forme', () => {
    const f = [createFighter('braizou', 0, 100), createFighter('plouffy', 0, 100), createFighter('voltik', 0, 100)];
    f[1]!.hp = 40;
    expect(pickTarget(f, 0)).toBe(2);
    expect(pickTarget(f, 2)).toBe(0);
  });

  it('va jusqu’au KO et classe les joueurs', () => {
    let f = [createFighter('braizou', 0, 60), createFighter('plouffy', 0, 60), createFighter('voltik', 0, 60)];
    // le joueur 2 rate jusqu'à tomber KO
    while (f[2]!.koRank === null) f = applyMiss(f, 2)!.fighters;
    expect(f[2]!.hp).toBe(0);
    expect(f[2]!.koRank).toBe(0);
    expect(applyMiss(f, 2)).toBeNull();
    // le joueur 0 frappe jusqu'à la fin
    let last = null;
    while (!combatIsOver(f)) {
      const r = applyHit(f, 0, 500)!;
      f = r.fighters;
      last = r.event;
    }
    expect(last).toMatchObject({ kind: 'hit', attacker: 0, target: 1, ko: true });
    expect(combatRanking(f)).toEqual([0, 1, 2]);
    expect(applyHit(f, 0, 500)).toBeNull();
  });

  it('une erreur coûte un peu de vie', () => {
    const r = applyMiss([createFighter('braizou', 0, 100), createFighter('plouffy', 0, 100)], 0)!;
    expect(r.fighters[0]!.hp).toBe(100 - MISS_DAMAGE);
    expect(r.event).toEqual({ kind: 'miss', player: 0, damage: MISS_DAMAGE, ko: false });
  });
});
