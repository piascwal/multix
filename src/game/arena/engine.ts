import { afterAnswer, clockIsOver, clockRanking, drain, drainRate, type ClockStanding } from './clock';
import { applyHit, applyMiss, combatIsOver, combatRanking, createFighter, type CombatEvent, type Fighter } from './combat';
import type { DuelSettings } from './settings';

/** Un participant : son multimon (pour le combat) et son handicap, ajouté à chacun de ses temps de réponse. */
export interface ArenaEntrant {
  multimonId: string;
  stage: number;
  handicapMs: number;
}

/** Ligne de classement : le joueur et ce qu'on affiche à côté de son nom. */
export interface ArenaRankLine {
  player: number;
  detail: string;
}

/**
 * Partie Time Attack ou Combat, quel que soit l'écran : un seul téléphone ou
 * l'hôte d'une partie en réseau. Reçoit les réponses et le temps qui passe,
 * tient les jauges et dit quand c'est fini.
 */
export class ArenaEngine {
  fighters: Fighter[];
  clocks: ClockStanding[];
  /** Temps de partie écoulé (ms). */
  elapsedMs = 0;
  /** Dernier événement de combat, pour l'animer. */
  lastEvent: CombatEvent | null = null;

  constructor(
    readonly settings: DuelSettings,
    private readonly entrants: readonly ArenaEntrant[],
  ) {
    this.fighters = entrants.map((e) => createFighter(e.multimonId, e.stage, settings.length));
    this.clocks = entrants.map(() => ({ leftMs: settings.length * 1000, correct: 0, outAtMs: null }));
  }

  get combat(): boolean {
    return this.settings.mode === 'combat';
  }

  get rate(): number {
    return drainRate(this.elapsedMs);
  }

  /** Ce joueur peut-il encore répondre ? */
  inPlay(player: number): boolean {
    if (this.isOver) return false;
    return this.combat ? this.fighters[player]?.koRank === null : this.clocks[player]?.outAtMs === null;
  }

  get isOver(): boolean {
    return this.combat ? combatIsOver(this.fighters) : clockIsOver(this.clocks);
  }

  /** Une réponse du joueur ; renvoie faux si elle ne compte pas (joueur éliminé, partie finie). */
  answer(player: number, correct: boolean, reactionMs: number): boolean {
    if (!this.inPlay(player)) return false;
    const ms = reactionMs + (this.entrants[player]?.handicapMs ?? 0);
    if (this.combat) {
      const r = correct ? applyHit(this.fighters, player, ms) : applyMiss(this.fighters, player);
      if (!r) return false;
      this.fighters = r.fighters;
      this.lastEvent = r.event;
      return true;
    }
    this.clocks = this.clocks.map((c, i) =>
      i === player ? { ...c, leftMs: afterAnswer(c.leftMs, correct, ms), correct: c.correct + (correct ? 1 : 0) } : c,
    );
    return true;
  }

  /** Le temps passe (Time Attack seulement). */
  tick(deltaMs: number): void {
    if (this.combat || this.isOver) return;
    const at = this.elapsedMs;
    this.elapsedMs += deltaMs;
    this.clocks = this.clocks.map((c) => {
      if (c.outAtMs !== null) return c;
      const leftMs = drain(c.leftMs, at, deltaMs);
      return leftMs > 0 ? { ...c, leftMs } : { ...c, leftMs: 0, outAtMs: this.elapsedMs };
    });
  }

  /** Un joueur quitte la partie (déconnexion) : il est éliminé sur-le-champ. */
  eliminate(player: number): void {
    if (!this.inPlay(player)) return;
    if (this.combat) {
      this.fighters = this.fighters.map((f, i) => (i === player ? { ...f, hp: 0, koRank: this.fighters.filter((x) => x.koRank !== null).length } : f));
    } else {
      this.clocks = this.clocks.map((c, i) => (i === player ? { ...c, leftMs: 0, outAtMs: this.elapsedMs } : c));
    }
  }

  ranking(): ArenaRankLine[] {
    return rankingOf(this.settings.mode === 'combat', this.fighters, this.clocks);
  }
}

/** Classement et détails, à partir des jauges (aussi chez un invité, qui n'a pas de moteur). */
export function rankingOf(combat: boolean, fighters: readonly Fighter[], clocks: readonly ClockStanding[]): ArenaRankLine[] {
  if (combat)
    return combatRanking(fighters).map((player) => {
      const f = fighters[player]!;
      return { player, detail: f.koRank === null ? `${f.hp} PV` : 'K.O.' };
    });
  return clockRanking(clocks).map((player) => {
    const n = clocks[player]!.correct;
    return { player, detail: `${n} bonne${n > 1 ? 's' : ''} réponse${n > 1 ? 's' : ''}` };
  });
}
