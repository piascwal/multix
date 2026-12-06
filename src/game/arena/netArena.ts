import { MULTIMONS } from '../multimon/roster';
import type { CombatEvent } from './combat';

/**
 * Messages réseau du Time Attack et du combat, validés et bornés ici comme le
 * reste du protocole (cf. netDuel.ts). L'hôte fait autorité : il reçoit chaque
 * réponse, fait tourner le moteur et diffuse les jauges de tout le monde.
 */

const MAX_PLAYERS = 10;
const MAX_HP = 1000;
/** Au-delà, une partie de Time Attack n'a plus de sens (une heure). */
const MAX_MS = 3_600_000;
const MAX_REACTION_MS = 120_000;
const MAX_STAGE = 20;

/** Le multimon qu'un joueur emmène au combat, et l'évolution qu'il a atteinte. */
export interface MonPick {
  id: string;
  stage: number;
}

export type ArenaHostMessage =
  /** Combat : vie de chacun, ordre des K.O., et ce qui vient de se passer (pour l'animer). */
  | { t: 'fight'; hp: number[]; ko: (number | null)[]; ev: CombatEvent | null }
  /** Time Attack : compteur, bonnes réponses et moment d'élimination de chacun. */
  | { t: 'clocks'; left: number[]; correct: number[]; outAt: (number | null)[]; elapsed: number }
  /** Fin de la partie : les jauges envoyées juste avant font le classement. */
  | { t: 'over' };

export type ArenaGuestMessage = { t: 'paced'; ok: boolean; ms: number } | { t: 'mon'; id: string; stage: number };

const isInt = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;

const isNum = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

const isList = <T>(v: unknown, ok: (x: unknown) => x is T): v is T[] =>
  Array.isArray(v) && v.length >= 2 && v.length <= MAX_PLAYERS && v.every(ok);

const orNull =
  <T>(ok: (x: unknown) => x is T) =>
  (x: unknown): x is T | null =>
    x === null || ok(x);

const isMonId = (v: unknown): v is string => typeof v === 'string' && MULTIMONS.some((m) => m.id === v);

function parseMon(v: unknown): MonPick | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  return isMonId(o.id) && isInt(o.stage, 0, MAX_STAGE) ? { id: o.id, stage: o.stage } : null;
}

/** Les multimons des joueurs (null : pas encore choisi), un par joueur. */
export function parseMons(v: unknown, count: number): (MonPick | null)[] | null {
  if (!Array.isArray(v) || v.length !== count) return null;
  const mons = v.map((x) => (x === null ? null : parseMon(x)));
  return mons.every((x, i) => x !== null || v[i] === null) ? mons : null;
}

function parseEvent(v: unknown, n: number): CombatEvent | null | undefined {
  if (v === null) return null;
  if (!v || typeof v !== 'object') return undefined;
  const e = v as Record<string, unknown>;
  if (typeof e.ko !== 'boolean' || !isInt(e.damage, 0, MAX_HP)) return undefined;
  if (e.kind === 'miss' && isInt(e.player, 0, n - 1)) return { kind: 'miss', player: e.player, damage: e.damage, ko: e.ko };
  if (e.kind === 'hit' && isInt(e.attacker, 0, n - 1) && isInt(e.target, 0, n - 1) && typeof e.strong === 'boolean')
    return { kind: 'hit', attacker: e.attacker, target: e.target, damage: e.damage, strong: e.strong, ko: e.ko };
  return undefined;
}

export function parseArenaHost(m: Record<string, unknown>): ArenaHostMessage | null {
  if (m.t === 'over') return { t: 'over' };
  if (m.t === 'fight') {
    const { hp, ko } = m;
    if (!isList(hp, (x): x is number => isInt(x, 0, MAX_HP))) return null;
    if (!isList(ko, orNull((x): x is number => isInt(x, 0, MAX_PLAYERS))) || ko.length !== hp.length) return null;
    const ev = parseEvent(m.ev, hp.length);
    return ev === undefined ? null : { t: 'fight', hp, ko, ev };
  }
  if (m.t === 'clocks') {
    const { left, correct, outAt } = m;
    if (!isList(left, (x): x is number => isNum(x, 0, MAX_MS))) return null;
    if (!isList(correct, (x): x is number => isInt(x, 0, 100_000)) || correct.length !== left.length) return null;
    if (!isList(outAt, orNull((x): x is number => isNum(x, 0, MAX_MS))) || outAt.length !== left.length) return null;
    if (!isNum(m.elapsed, 0, MAX_MS)) return null;
    return { t: 'clocks', left, correct, outAt, elapsed: m.elapsed };
  }
  return null;
}

export function parseArenaGuest(m: Record<string, unknown>): ArenaGuestMessage | null {
  if (m.t === 'paced') {
    if (typeof m.ok !== 'boolean' || typeof m.ms !== 'number' || !Number.isFinite(m.ms)) return null;
    return { t: 'paced', ok: m.ok, ms: Math.min(MAX_REACTION_MS, Math.max(0, m.ms)) };
  }
  if (m.t === 'mon') {
    const mon = parseMon(m);
    return mon ? { t: 'mon', ...mon } : null;
  }
  return null;
}
