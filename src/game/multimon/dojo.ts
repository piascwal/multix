// Dojo : les multimon gardent leurs points d'évolution d'une partie à l'autre (sur l'appareil). Pour donner
// envie de revenir souvent, un multimon qu'on laisse au repos régresse un peu chaque jour, jusqu'à redevenir
// un bébé au bout d'une semaine sans jouer avec lui (durée réglable dans l'application). Logique pure,
// horloge passée en paramètre pour les tests.
import { loadCollection } from './collection';
import { scoreForStage, stageForScore } from './evolution';
import { MULTIMONS } from './roster';

const STORAGE_KEY = 'multifusion_dojo';
const SETTINGS_KEY = 'multifusion_dojo_settings';
export const DAY_MS = 24 * 60 * 60 * 1000;

export interface DojoEntry {
  /** Points d'évolution au moment de la dernière partie (avant toute régression). */
  xp: number;
  /** Date de la dernière partie avec ce multimon (ms). */
  last: number;
  /** Évolution montrée au joueur la dernière fois (pour lui annoncer une régression). */
  seen: number;
}

export type DojoState = Record<string, DojoEntry>;

export interface DecaySettings {
  /**
   * Jours sans jouer avec lui pour qu'un multimon redevienne bébé, quelle que soit sa forme (0 : jamais).
   * Chaque jour entier de repos lui retire la même part de ses points.
   */
  daysToBaby: number;
}

/** Réglage de départ, choisi par Mathieu : une baisse chaque jour, retour au bébé en une semaine. */
export const DEFAULT_DECAY: DecaySettings = { daysToBaby: 7 };
export const DAYS_TO_BABY_CHOICES = [3, 5, 7, 10, 14, 0] as const;

const STAGES = 12;

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // stockage indisponible (navigation privée) : le dojo vaut pour cette session
  }
}

export function loadDecaySettings(): DecaySettings {
  const saved = read<Partial<DecaySettings>>(SETTINGS_KEY) ?? {};
  return { daysToBaby: typeof saved.daysToBaby === 'number' ? saved.daysToBaby : DEFAULT_DECAY.daysToBaby };
}

export function saveDecaySettings(settings: DecaySettings): void {
  write(SETTINGS_KEY, settings);
}

/**
 * État du dojo. À la première ouverture, chaque multimon reprend la plus haute évolution découverte avant
 * l'arrivée du dojo (cadeau de bienvenue), comptée comme jouée maintenant.
 */
export function loadDojo(now: number): DojoState {
  const saved = read<DojoState>(STORAGE_KEY);
  if (saved && typeof saved === 'object') return saved;
  const { best } = loadCollection();
  const state: DojoState = {};
  for (const m of MULTIMONS) {
    const stage = Math.max(0, best[m.id] ?? 0);
    state[m.id] = { xp: scoreForStage(stage), last: now, seen: stage };
  }
  write(STORAGE_KEY, state);
  return state;
}

const entryOf = (state: DojoState, id: string, now: number): DojoEntry => state[id] ?? { xp: 0, last: now, seen: 0 };

/** Jours entiers passés depuis la dernière partie avec ce multimon. */
const idleDaysOf = (entry: DojoEntry, now: number) => Math.max(0, Math.floor((now - entry.last) / DAY_MS));

/** Points d'évolution aujourd'hui, une fois la régression appliquée (une baisse par jour entier). */
export function decayedXp(entry: DojoEntry, now: number, settings: DecaySettings): number {
  if (settings.daysToBaby <= 0) return entry.xp;
  const left = Math.max(0, 1 - idleDaysOf(entry, now) / settings.daysToBaby);
  return Math.round(entry.xp * left);
}

export type Mood = 'fit' | 'tired' | 'fading';

export interface DojoStatus {
  xp: number;
  stage: number;
  /** Jours avant de redevenir bébé sans jouer. */
  daysLeft: number;
  /** En forme (joué aujourd'hui), commence à baisser, ou baisse nettement. */
  mood: Mood;
  /** Part de sa forme gardée, de 1 (il vient de jouer) à 0 (redevenu bébé). */
  energy: number;
  /** Évolutions perdues depuis la dernière fois qu'on l'a vu. */
  lostSinceSeen: number;
  seen: number;
}

export function dojoStatus(state: DojoState, id: string, now: number, settings: DecaySettings): DojoStatus {
  const entry = entryOf(state, id, now);
  const xp = decayedXp(entry, now, settings);
  const stage = stageForScore(xp, STAGES);
  const idle = idleDaysOf(entry, now);
  const decays = settings.daysToBaby > 0;
  const energy = decays ? Math.max(0, 1 - idle / settings.daysToBaby) : 1;
  let mood: Mood = 'fit';
  if (decays && idle >= 1) mood = energy > 2 / 3 ? 'tired' : 'fading';
  return {
    xp,
    stage,
    daysLeft: decays ? Math.max(0, settings.daysToBaby - idle) : Infinity,
    mood,
    energy,
    lostSinceSeen: Math.max(0, entry.seen - stage),
    seen: entry.seen,
  };
}

/** Le joueur a vu l'évolution actuelle de ces multimon (après l'annonce d'une régression). */
export function markSeen(state: DojoState, now: number, settings: DecaySettings): DojoState {
  const next: DojoState = { ...state };
  for (const m of MULTIMONS) {
    const entry = entryOf(state, m.id, now);
    next[m.id] = { ...entry, seen: dojoStatus(state, m.id, now, settings).stage };
  }
  write(STORAGE_KEY, next);
  return next;
}

export interface DojoGain {
  /** Points avant la partie (régression comprise) et après. */
  before: number;
  after: number;
  from: number;
  to: number;
}

/**
 * Fin de partie : le multimon gagne les points de la partie (multipliés pendant un niveau bonus), et son
 * repos repart de zéro.
 */
export function recordDojoGame(id: string, score: number, now: number, settings: DecaySettings, multiplier = 1): DojoGain {
  const state = loadDojo(now);
  const before = decayedXp(entryOf(state, id, now), now, settings);
  const after = before + Math.max(0, Math.round(score * multiplier));
  const to = stageForScore(after, STAGES);
  write(STORAGE_KEY, { ...state, [id]: { xp: after, last: now, seen: to } });
  return { before, after, from: stageForScore(before, STAGES), to };
}

/** Phrase courte sur l'état d'un multimon, pour sa carte. */
export function moodLabel(status: DojoStatus): string {
  if (status.mood === 'fit') return 'En forme';
  if (status.xp === 0) return 'Il t’attend';
  if (status.mood === 'fading') return 'Il régresse !';
  return 'Joue vite !';
}
