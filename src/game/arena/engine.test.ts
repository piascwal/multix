import { describe, expect, it } from 'vitest';
import { ArenaEngine, rankingOf } from './engine';
import { parseArenaGuest, parseArenaHost, parseMons } from './netArena';
import { applyMessage, engineMessage, initialView } from './view';

const entrants = (handicaps: number[]) => handicaps.map((handicapMs) => ({ multimonId: 'plouffy', stage: 0, handicapMs }));

describe('moteur Time Attack / Combat', () => {
  it('ajoute le handicap au temps de réponse avant de calculer les dégâts', () => {
    const e = new ArenaEngine({ mode: 'combat', length: 100 }, entrants([0, 10_000]));
    e.answer(0, true, 500);
    expect(e.fighters[1]!.hp).toBe(80);
    e.answer(1, true, 500);
    expect(e.fighters[0]!.hp).toBe(94);
  });

  it('fait fondre les compteurs et s’arrête quand il ne reste qu’un joueur', () => {
    const e = new ArenaEngine({ mode: 'timeattack', length: 30 }, entrants([0, 0, 0]));
    e.answer(0, true, 1000);
    for (let i = 0; i < 300 && !e.isOver; i++) e.tick(100);
    expect(e.isOver).toBe(true);
    expect(e.ranking()[0]).toEqual({ player: 0, detail: '1 bonne réponse' });
    expect(e.answer(0, true, 1000)).toBe(false);
  });

  it('élimine un joueur parti', () => {
    const e = new ArenaEngine({ mode: 'combat', length: 60 }, entrants([0, 0]));
    e.eliminate(1);
    expect(e.isOver).toBe(true);
    expect(rankingOf(true, e.fighters, e.clocks).map((r) => r.detail)).toEqual(['60 PV', 'K.O.']);
  });

  it('les invités voient les mêmes jauges que l’hôte', () => {
    const e = new ArenaEngine({ mode: 'combat', length: 100 }, entrants([0, 0, 0]));
    e.answer(2, true, 500);
    const msg = parseArenaHost(JSON.parse(JSON.stringify(engineMessage(e, true))) as Record<string, unknown>)!;
    const v = applyMessage(initialView(e.settings, [null, null, null]), msg);
    expect(v.fighters.map((f) => f.hp)).toEqual(e.fighters.map((f) => f.hp));
    expect(v.ev).toEqual(e.lastEvent);
    expect(v.seq).toBe(1);

    const t = new ArenaEngine({ mode: 'timeattack', length: 60 }, entrants([0, 0]));
    t.tick(25_000);
    const tv = applyMessage(initialView(t.settings, [null, null]), engineMessage(t, false));
    expect(tv.clocks[0]!.leftMs).toBe(35_000);
    expect(tv.rate).toBeCloseTo(1.15);
  });
});

describe('messages réseau du Time Attack et du combat', () => {
  it('refuse les messages mal formés', () => {
    expect(parseArenaHost({ t: 'fight', hp: [10], ko: [null], ev: null })).toBeNull();
    expect(parseArenaHost({ t: 'fight', hp: [10, -1], ko: [null, null], ev: null })).toBeNull();
    expect(parseArenaHost({ t: 'fight', hp: [10, 0], ko: [null, 0], ev: { kind: 'hit', attacker: 0, target: 5, damage: 3, strong: false, ko: true } })).toBeNull();
    expect(parseArenaHost({ t: 'clocks', left: [1, 2], correct: [0, 0], outAt: [null], elapsed: 0 })).toBeNull();
    expect(parseArenaHost({ t: 'over' })).toEqual({ t: 'over' });
  });

  it('borne les réponses des invités et valide leur multimon', () => {
    expect(parseArenaGuest({ t: 'paced', ok: true, ms: -3 })).toEqual({ t: 'paced', ok: true, ms: 0 });
    expect(parseArenaGuest({ t: 'paced', ok: 'oui', ms: 3 })).toBeNull();
    expect(parseArenaGuest({ t: 'mon', id: 'voltik', stage: 4 })).toEqual({ t: 'mon', id: 'voltik', stage: 4 });
    expect(parseArenaGuest({ t: 'mon', id: 'inconnu', stage: 4 })).toBeNull();
    expect(parseMons([null, { id: 'givrou', stage: 1 }], 2)).toEqual([null, { id: 'givrou', stage: 1 }]);
    expect(parseMons([{ id: 'givrou', stage: -1 }], 1)).toBeNull();
  });
});
