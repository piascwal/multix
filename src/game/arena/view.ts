import { drainRate, type ClockStanding } from './clock';
import { createFighter, type CombatEvent, type Fighter } from './combat';
import type { ArenaEngine } from './engine';
import type { ArenaHostMessage, MonPick } from './netArena';
import type { DuelSettings } from './settings';

/**
 * Ce qu'un appareil sait d'une partie Time Attack ou Combat en réseau : chez
 * l'hôte, une copie de son moteur ; chez un invité, ce que l'hôte a diffusé.
 */
export interface ArenaView {
  combat: boolean;
  settings: DuelSettings;
  fighters: Fighter[];
  clocks: ClockStanding[];
  rate: number;
  /** Dernier événement de combat et son numéro, pour ne l'animer qu'une fois. */
  ev: CombatEvent | null;
  seq: number;
}

/** Jauges pleines au lancement, avant le premier message de l'hôte. */
export function initialView(settings: DuelSettings, mons: readonly (MonPick | null)[]): ArenaView {
  return {
    combat: settings.mode === 'combat',
    settings,
    fighters: mons.map((m) => createFighter(m?.id ?? 'braizou', m?.stage ?? 0, settings.length)),
    clocks: mons.map(() => ({ leftMs: settings.length * 1000, correct: 0, outAtMs: null })),
    rate: 1,
    ev: null,
    seq: 0,
  };
}

/** Le message que l'hôte diffuse pour que tout le monde voie les mêmes jauges. */
export function engineMessage(e: ArenaEngine, withEvent: boolean): ArenaHostMessage {
  if (e.combat)
    return { t: 'fight', hp: e.fighters.map((f) => f.hp), ko: e.fighters.map((f) => f.koRank), ev: withEvent ? e.lastEvent : null };
  return {
    t: 'clocks',
    left: e.clocks.map((c) => Math.round(c.leftMs)),
    correct: e.clocks.map((c) => c.correct),
    outAt: e.clocks.map((c) => (c.outAtMs === null ? null : Math.round(c.outAtMs))),
    elapsed: Math.round(e.elapsedMs),
  };
}

/** Applique un message de l'hôte à la vue d'un invité (un message d'une autre taille est ignoré). */
export function applyMessage(view: ArenaView, m: ArenaHostMessage): ArenaView {
  if (m.t === 'fight' && m.hp.length === view.fighters.length) {
    const fighters = view.fighters.map((f, i) => ({ ...f, hp: m.hp[i]!, koRank: m.ko[i] ?? null }));
    return { ...view, fighters, ev: m.ev, seq: m.ev ? view.seq + 1 : view.seq };
  }
  if (m.t === 'clocks' && m.left.length === view.clocks.length) {
    const clocks = m.left.map((leftMs, i) => ({ leftMs, correct: m.correct[i]!, outAtMs: m.outAt[i] ?? null }));
    return { ...view, clocks, rate: drainRate(m.elapsed) };
  }
  return view;
}
