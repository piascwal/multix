import { useRef, useState } from 'preact/hooks';
import { ArenaEngine } from '../game/arena/engine';
import type { ArenaHostMessage, MonPick } from '../game/arena/netArena';
import { applyMessage, engineMessage, initialView, type ArenaView } from '../game/arena/view';
import type { NetRules } from '../game/netDuel';
import type { HostRoom } from './hostRoom';
import type { NetLink } from './lobby';

/** Pas du compteur chez l'hôte, et fréquence de diffusion des compteurs (un pas sur deux). */
export const ARENA_TICK_MS = 100;
const BROADCAST_EVERY = 2;

/**
 * Time Attack et combat en réseau, côté hôte : il fait tourner le moteur, reçoit
 * les réponses de tous et diffuse les jauges. `onOver` est appelé une fois, à la fin.
 */
export function useArenaHost(room: HostRoom, onOver: () => void) {
  const [view, setView] = useState<ArenaView | null>(null);
  const r = useRef({ engine: null as ArenaEngine | null, timer: undefined as ReturnType<typeof setInterval> | undefined, seq: 0 }).current;

  function publish(withEvent: boolean): void {
    const e = r.engine;
    if (!e) return;
    const msg = engineMessage(e, withEvent);
    room.broadcast(msg);
    if (withEvent && e.lastEvent) r.seq++;
    setView({
      combat: e.combat,
      settings: e.settings,
      fighters: e.fighters,
      clocks: e.clocks,
      rate: e.rate,
      ev: withEvent ? e.lastEvent : null,
      seq: r.seq,
    });
    if (e.isOver) finish();
  }

  function finish(): void {
    clearInterval(r.timer);
    if (!r.engine) return;
    r.engine = null;
    room.broadcast({ t: 'over' });
    onOver();
  }

  function start(rules: NetRules): void {
    stop();
    const e = new ArenaEngine(rules, room.entrants);
    r.engine = e;
    room.gone.forEach((g, i) => g && e.eliminate(i));
    setView(initialView(rules, room.mons));
    room.onPaced = (seat, ok, ms) => {
      // en combat, seules les erreurs passent par ici : les attaques sont arbitrées comme en course
      if (e.combat && ok) return;
      if (r.engine?.answer(seat, ok, ms)) publish(true);
    };
    if (!e.combat) {
      let last = performance.now();
      let n = 0;
      r.timer = setInterval(() => {
        const now = performance.now();
        e.tick(now - last);
        last = now;
        if (++n % BROADCAST_EVERY === 0 || e.isOver) publish(false);
      }, ARENA_TICK_MS);
    }
    publish(false);
  }

  /** Réponse de l'hôte lui-même ; faux s'il est éliminé. */
  function answer(correct: boolean, reactionMs: number): boolean {
    const e = r.engine;
    if (!e || !e.answer(0, correct, reactionMs)) return false;
    const still = e.inPlay(0);
    publish(true);
    return still;
  }

  /** Combat : le joueur le plus rapide de la manche attaque. Renvoie vrai si le combat est fini. */
  function hit(winner: number, reactionMs: number): boolean {
    const e = r.engine;
    if (!e) return true;
    e.answer(winner, true, reactionMs);
    publish(true);
    return r.engine === null;
  }

  /** Ce joueur peut-il encore jouer (pas K.O., pas à court de temps) ? */
  function inPlay(seat: number): boolean {
    return r.engine?.inPlay(seat) ?? false;
  }

  /** Un joueur est parti : éliminé sur-le-champ. */
  function leave(seat: number): void {
    if (!r.engine) return;
    r.engine.eliminate(seat);
    publish(false);
  }

  function stop(): void {
    clearInterval(r.timer);
    r.engine = null;
    setView(null);
  }

  return { view, start, answer, hit, inPlay, leave, stop };
}

/** Time Attack et combat en réseau, côté invité : il annonce ses réponses et affiche ce que l'hôte diffuse. */
export function useArenaGuest(link: NetLink) {
  const [view, setView] = useState<ArenaView | null>(null);
  const r = useRef({ me: -1, view: null as ArenaView | null }).current;

  /** Début de partie : jauges pleines en Time Attack et en combat, aucune en course. */
  function begin(rules: NetRules, mons: readonly (MonPick | null)[], me: number): void {
    r.me = me;
    r.view = rules.mode === 'race' ? null : initialView(rules, mons);
    setView(r.view);
  }

  function apply(msg: ArenaHostMessage): void {
    if (!r.view) return;
    r.view = applyMessage(r.view, msg);
    setView(r.view);
  }

  function inPlay(): boolean {
    const v = r.view;
    if (!v || r.me < 0) return false;
    return v.combat ? v.fighters[r.me]?.koRank === null : v.clocks[r.me]?.outAtMs === null;
  }

  /** Notre réponse, envoyée à l'hôte qui l'arbitre ; faux si l'on est déjà éliminé. */
  function answer(correct: boolean, reactionMs: number): boolean {
    if (!inPlay()) return false;
    link.send({ t: 'paced', ok: correct, ms: reactionMs });
    return true;
  }

  return { view, begin, apply, answer, inPlay };
}
