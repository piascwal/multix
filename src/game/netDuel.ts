import { DEFAULT_SETTINGS, parseSettings, type DuelSettings } from './arena/settings';
import { parseArenaHost, parseArenaGuest, type ArenaGuestMessage, type ArenaHostMessage, type MonPick, parseMons } from './arena/netArena';
import { MAX_TABLE, MIN_TABLE } from './tables';

/**
 * Partie multi en réseau (deux joueurs ou plus) : protocole et arbitrage,
 * purs et testés.
 *
 * L'hôte (joueur 0) fait autorité : il tire les questions, reçoit les bonnes
 * réponses des invités (joueurs 1, 2, ...) et décide qui marque. Tout ce qui
 * arrive du réseau est suspect, même chiffré : chaque message est validé et
 * borné ici avant d'atteindre l'interface.
 */

/** Pseudo « sûr » de lan-kit (`TEXTE_SUR`) : majuscules, chiffres, espaces, 14 caractères. */
const SAFE_NAME = /^[A-Z0-9 ]{1,14}$/;
const MAX_MULTIPLIER = 10;
const MAX_ROUND = 1_000_000;
/** Au-delà, une réponse n'a plus de sens (manche figée, onglet en arrière-plan). */
const MAX_REACTION_MS = 120_000;
/** Assez pour une classe autour d'une table ; au-delà le tableau des scores ne tient plus à l'écran. */
export const MAX_PLAYERS = 10;

/** Ce que l'hôte annonce sur le réseau, visible par ceux qui cherchent une partie. */
export interface NetDuelAd {
  name: string;
  tables: number[];
  /** Joueurs déjà dans le salon, hôte compris. */
  players: number;
}

/**
 * Règles de la partie, choisies par l'hôte : le mode (course, Time Attack,
 * combat) et sa longueur. En course, `length` est le score à atteindre.
 */
export type NetRules = DuelSettings;

export const DEFAULT_RULES: NetRules = DEFAULT_SETTINGS;
/** En combat, les scores comptent les attaques réussies : bien plus que l'objectif d'une course. */
const MAX_SCORE = 10_000;

export const parseRules = parseSettings;

export type HostMessage =
  /** Qui est dans le salon (avant et pendant la partie) ; `gone` : parti en cours de route. */
  | { t: 'players'; names: string[]; gone: boolean[]; handicaps: number[]; mons: (MonPick | null)[]; rules: NetRules }
  /** Début de partie (ou revanche) : `you` est la place de ce joueur dans `names`. */
  | { t: 'start'; you: number; rules: NetRules; tables: number[] }
  | { t: 'question'; n: number; table: number; multiplier: number; options: number[] }
  | { t: 'round'; n: number; winner: number; scores: number[] }
  | ArenaHostMessage;

/**
 * En course, l'invité n'envoie que ses bonnes réponses : il vérifie lui-même les
 * mauvaises. En Time Attack et en combat, il annonce chaque réponse (`paced`), et
 * dans le salon, le multimon qu'il a choisi (`mon`).
 */
export type GuestMessage = { t: 'answer'; n: number; value: number; reactionMs: number } | ArenaGuestMessage;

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
  if (!isName(o.name) || !tables || !isInt(o.players, 1, MAX_PLAYERS)) return null;
  return { name: o.name, tables, players: o.players };
}

/**
 * Un pseudo reste « par défaut » tant que le joueur n'a rien saisi de à lui :
 * vide, ou `Joueur`, `Joueur 2`... On l'oblige alors à en choisir un, pour que
 * les autres sachent qui est qui.
 */
export function isDefaultName(name: string): boolean {
  const n = name.trim();
  return n === '' || /^joueur( ?\d+)?$/i.test(n);
}

/** Un nom libre de la liste : `LEA`, puis `LEA 2`, `LEA 3`... (14 caractères au plus). */
export function uniqueName(name: string, taken: readonly string[]): string {
  if (!taken.includes(name)) return name;
  for (let i = 2; ; i++) {
    const suffix = ` ${i}`;
    const candidate = name.slice(0, 14 - suffix.length).trimEnd() + suffix;
    if (!taken.includes(candidate)) return candidate;
  }
}

const isScores = (v: unknown): v is number[] =>
  Array.isArray(v) && v.length >= 2 && v.length <= MAX_PLAYERS && v.every((x) => isInt(x, 0, MAX_SCORE));

export function parseHostMessage(o: unknown): HostMessage | null {
  if (!o || typeof o !== 'object') return null;
  const m = o as Record<string, unknown>;
  if (m.t === 'players') {
    const { names, gone } = m;
    if (!Array.isArray(names) || names.length < 1 || names.length > MAX_PLAYERS || !names.every(isName)) return null;
    if (!Array.isArray(gone) || gone.length !== names.length || !gone.every((g) => typeof g === 'boolean')) return null;
    const h = m.handicaps;
    if (!Array.isArray(h) || h.length !== names.length || !h.every((x) => isInt(x, 0, MAX_HANDICAP_MS))) return null;
    const mons = parseMons(m.mons, names.length);
    const rules = parseRules(m.rules);
    if (!mons || !rules) return null;
    return { t: 'players', names: names as string[], gone: gone as boolean[], handicaps: h as number[], mons, rules };
  }
  if (m.t === 'start') {
    const rules = parseRules(m.rules);
    const tables = validateTables(m.tables);
    return isInt(m.you, 1, MAX_PLAYERS - 1) && rules && tables ? { t: 'start', you: m.you, rules, tables } : null;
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
    if (!isInt(m.n, 0, MAX_ROUND) || !isScores(m.scores) || !isInt(m.winner, 0, m.scores.length - 1)) return null;
    return { t: 'round', n: m.n, winner: m.winner, scores: m.scores };
  }
  return parseArenaHost(m);
}

export function parseGuestMessage(o: unknown): GuestMessage | null {
  if (!o || typeof o !== 'object') return null;
  const m = o as Record<string, unknown>;
  if (m.t !== 'answer') return parseArenaGuest(m);
  if (!isInt(m.n, 0, MAX_ROUND) || !isInt(m.value, 0, 1000)) return null;
  if (typeof m.reactionMs !== 'number' || !Number.isFinite(m.reactionMs)) return null;
  const reactionMs = Math.min(MAX_REACTION_MS, Math.max(0, m.reactionMs));
  return { t: 'answer', n: m.n, value: m.value, reactionMs };
}

/** Premier joueur à atteindre le score cible, ou null. */
export function netWinner(scores: readonly number[], target: number): number | null {
  const i = scores.findIndex((s) => s >= target);
  return i < 0 ? null : i;
}

/**
 * Délai de grâce de l'hôte : après la première bonne réponse reçue, il attend
 * les autres le temps d'un aller-retour du joueur le plus lent (celui-ci a vu
 * la question une demi-latence plus tard, et sa réponse met une demi-latence
 * à revenir).
 */
export function graceMs(latencyMs: number | null): number {
  const rtt = latencyMs ?? 200;
  return Math.min(600, Math.max(60, Math.round(rtt + 80)));
}

type Schedule = (fn: () => void, ms: number) => unknown;
type Cancel = (handle: unknown) => void;

/** Handicaps proposés à l'hôte, en millisecondes : de quelques dixièmes à 10 s. */
export const HANDICAP_STEPS_MS = [0, 200, 500, 1000, 1500, 2000, 3000, 5000, 7000, 10_000] as const;
export const MAX_HANDICAP_MS = 10_000;

/** Le cran de handicap suivant (`dir` = 1) ou précédent (-1), borné. */
export function stepHandicap(ms: number, dir: 1 | -1): number {
  const i = HANDICAP_STEPS_MS.findIndex((h) => h >= ms);
  const at = i < 0 ? HANDICAP_STEPS_MS.length - 1 : i;
  const next = Math.min(HANDICAP_STEPS_MS.length - 1, Math.max(0, at + dir));
  return HANDICAP_STEPS_MS[next]!;
}

/** `0,5 s`, `2 s` : le handicap tel qu'on l'affiche. */
export const handicapLabel = (ms: number): string =>
  `${(ms / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} s`;

/**
 * Arbitre d'une manche, côté hôte. Sans lui, l'hôte gagnerait toutes les
 * égalités : ses clics sont locaux, ceux des invités arrivent avec la latence.
 * Chacun mesure donc son temps de réaction depuis l'affichage de la question,
 * et l'arbitre y ajoute le handicap du joueur : le plus petit total l'emporte
 * (à égalité, celui qui est arrivé le premier).
 *
 * Quand décider ? Tant qu'un autre joueur pourrait encore battre le meilleur
 * total, on attend. Un joueur de handicap `h` ne bat un total `T` qu'en
 * réagissant avant `T - h` ; sa réponse arrive alors au plus tard un
 * aller-retour (`grace`) après. D'où l'échéance : `T - h_min + grace`, où
 * `h_min` est le plus petit handicap des autres joueurs encore en jeu.
 * Sans handicap, cela revient à attendre `grace` après la première réponse.
 */
export class RoundReferee {
  private best: { player: number; total: number; reactionMs: number } | null = null;
  private timer: unknown = null;
  private decided = false;

  constructor(
    private readonly grace: number,
    /** Handicap de chaque joueur (ms) ; `Infinity` pour un joueur parti, qui ne répondra plus. */
    private readonly handicaps: readonly number[],
    /** Temps écoulé (ms) depuis l'affichage de la question chez l'hôte. */
    private readonly elapsed: () => number,
    private readonly onDecide: (winner: number) => void,
    private readonly schedule: Schedule = (fn, ms) => setTimeout(fn, ms),
    private readonly cancel: Cancel = (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
  ) {}

  get isDecided(): boolean {
    return this.decided;
  }

  /** Temps de réaction (sans handicap) de la meilleure réponse : en combat, il fixe les dégâts. */
  get bestReactionMs(): number | null {
    return this.best?.reactionMs ?? null;
  }

  /** Une bonne réponse (déjà vérifiée) du joueur `player`, `reactionMs` après l'affichage de sa question. */
  correct(player: number, reactionMs: number): void {
    if (this.decided) return;
    const total = reactionMs + (this.handicaps[player] ?? 0);
    if (this.best && total >= this.best.total) return;
    this.best = { player, total, reactionMs };
    const others = this.handicaps.filter((_, i) => i !== player);
    const minOther = others.length ? Math.min(...others) : Infinity;
    if (this.timer !== null) this.cancel(this.timer);
    if (!Number.isFinite(minOther)) {
      this.decide();
      return;
    }
    const deadline = total - minOther + this.grace;
    this.timer = this.schedule(() => this.decide(), Math.max(0, deadline - this.elapsed()));
  }

  private decide(): void {
    if (this.decided || !this.best) return;
    this.decided = true;
    this.timer = null;
    this.onDecide(this.best.player);
  }

  dispose(): void {
    this.decided = true;
    if (this.timer !== null) this.cancel(this.timer);
  }
}
