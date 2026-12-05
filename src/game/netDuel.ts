import { DUEL_TARGET_SCORE, type DuelPlayer } from './duel';

/**
 * Duel en réseau : protocole et arbitrage, purs et testés.
 *
 * L'hôte (joueur 1) fait autorité : il tire les questions, reçoit les bonnes
 * réponses de l'invité (joueur 2) et décide qui marque. Tout ce qui arrive du
 * réseau est suspect, même chiffré : chaque message est validé et borné ici
 * avant d'atteindre l'interface.
 */

/** Pseudo « sûr » de lan-kit (`TEXTE_SUR`) : majuscules, chiffres, espaces, 14 caractères. */
const SAFE_NAME = /^[A-Z0-9 ]{1,14}$/;
const MIN_TABLE = 2;
const MAX_TABLE = 12;
const MAX_MULTIPLIER = 10;
const MAX_ROUND = 1_000_000;
/** Au-delà, une réponse n'a plus de sens (manche figée, onglet en arrière-plan). */
const MAX_REACTION_MS = 120_000;

/** Ce que l'hôte annonce sur le réseau, visible par ceux qui cherchent une partie. */
export interface NetDuelAd {
  name: string;
  tables: number[];
}

export type HostMessage =
  | { t: 'start'; names: [string, string] }
  | { t: 'question'; n: number; table: number; multiplier: number; options: number[] }
  | { t: 'round'; n: number; winner: DuelPlayer; scores: [number, number] };

/** L'invité n'envoie que ses bonnes réponses : il vérifie lui-même les mauvaises. */
export type GuestMessage = { t: 'answer'; n: number; value: number; reactionMs: number };

const isInt = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;

const isName = (v: unknown): v is string => typeof v === 'string' && SAFE_NAME.test(v);

export function validateTables(v: unknown): number[] | null {
  if (!Array.isArray(v) || v.length === 0 || v.length > MAX_TABLE - MIN_TABLE + 1) return null;
  if (!v.every((x) => isInt(x, MIN_TABLE, MAX_TABLE))) return null;
  const tables = v as number[];
  return new Set(tables).size === tables.length ? [...tables].sort((a, b) => a - b) : null;
}

/** Valide le contenu d'une annonce reçue (le `valideContenu` de lan-kit). */
export function validateAd(o: Record<string, unknown>): NetDuelAd | null {
  const tables = validateTables(o.tables);
  return isName(o.name) && tables ? { name: o.name, tables } : null;
}

export function parseHostMessage(o: unknown): HostMessage | null {
  if (!o || typeof o !== 'object') return null;
  const m = o as Record<string, unknown>;
  if (m.t === 'start') {
    const names = m.names;
    if (Array.isArray(names) && names.length === 2 && isName(names[0]) && isName(names[1]))
      return { t: 'start', names: [names[0], names[1]] };
    return null;
  }
  if (m.t === 'question') {
    if (!isInt(m.n, 0, MAX_ROUND) || !isInt(m.table, MIN_TABLE, MAX_TABLE)) return null;
    if (!isInt(m.multiplier, 1, MAX_MULTIPLIER)) return null;
    const correct = m.table * m.multiplier;
    const options = m.options;
    if (!Array.isArray(options) || options.length < 2 || options.length > 6) return null;
    if (!options.every((x) => isInt(x, 0, 1000)) || new Set(options).size !== options.length) return null;
    if (!options.includes(correct)) return null;
    return { t: 'question', n: m.n, table: m.table, multiplier: m.multiplier, options: options as number[] };
  }
  if (m.t === 'round') {
    if (!isInt(m.n, 0, MAX_ROUND) || (m.winner !== 1 && m.winner !== 2)) return null;
    const s = m.scores;
    if (!Array.isArray(s) || s.length !== 2) return null;
    if (!isInt(s[0], 0, DUEL_TARGET_SCORE) || !isInt(s[1], 0, DUEL_TARGET_SCORE)) return null;
    return { t: 'round', n: m.n, winner: m.winner, scores: [s[0], s[1]] };
  }
  return null;
}

export function parseGuestMessage(o: unknown): GuestMessage | null {
  if (!o || typeof o !== 'object') return null;
  const m = o as Record<string, unknown>;
  if (m.t !== 'answer' || !isInt(m.n, 0, MAX_ROUND) || !isInt(m.value, 0, 1000)) return null;
  if (typeof m.reactionMs !== 'number' || !Number.isFinite(m.reactionMs)) return null;
  const reactionMs = Math.min(MAX_REACTION_MS, Math.max(0, m.reactionMs));
  return { t: 'answer', n: m.n, value: m.value, reactionMs };
}

/**
 * Délai de grâce de l'hôte : après sa propre bonne réponse, il attend la
 * réponse de l'invité le temps d'un aller-retour (l'invité a vu la question
 * une demi-latence plus tard, et sa réponse met une demi-latence à revenir).
 */
export function graceMs(latencyMs: number | null): number {
  const rtt = latencyMs ?? 200;
  return Math.min(600, Math.max(60, Math.round(rtt + 80)));
}

type Schedule = (fn: () => void, ms: number) => unknown;
type Cancel = (handle: unknown) => void;

/**
 * Arbitre d'une manche, côté hôte. Sans lui, l'hôte gagnerait toutes les
 * égalités : ses clics sont locaux, ceux de l'invité arrivent avec la latence.
 * Chacun mesure donc son temps de réaction depuis l'affichage de la question,
 * et le plus rapide l'emporte.
 * - L'invité répond juste avant que l'hôte n'ait répondu : l'invité gagne
 *   (l'hôte, s'il répond plus tard, aura forcément un temps plus long).
 * - L'hôte répond juste : on attend `grace` ms une éventuelle réponse plus
 *   rapide de l'invité, sinon l'hôte gagne.
 */
export class RoundReferee {
  private hostMs: number | null = null;
  private timer: unknown = null;
  private decided = false;

  constructor(
    private readonly grace: number,
    private readonly onDecide: (winner: DuelPlayer) => void,
    private readonly schedule: Schedule = (fn, ms) => setTimeout(fn, ms),
    private readonly cancel: Cancel = (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
  ) {}

  get isDecided(): boolean {
    return this.decided;
  }

  hostCorrect(reactionMs: number): void {
    if (this.decided || this.hostMs !== null) return;
    this.hostMs = reactionMs;
    this.timer = this.schedule(() => this.decide(1), this.grace);
  }

  guestCorrect(reactionMs: number): void {
    if (this.decided) return;
    // à égalité, l'invité l'emporte : sa mesure inclut le temps d'affichage, jamais en sa faveur
    if (this.hostMs === null || reactionMs <= this.hostMs) this.decide(2);
  }

  private decide(winner: DuelPlayer): void {
    if (this.decided) return;
    this.decided = true;
    if (this.timer !== null) this.cancel(this.timer);
    this.onDecide(winner);
  }

  dispose(): void {
    this.decided = true;
    if (this.timer !== null) this.cancel(this.timer);
  }
}
