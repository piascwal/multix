// Dojo : les multimon gardent leurs points d'évolution d'une partie à l'autre (sur l'appareil). Pour donner
// envie de revenir souvent, un multimon qu'on laisse au repos trop longtemps régresse : après un délai de
// grâce, il perd des évolutions chaque jour jusqu'à redevenir un bébé. Le délai et la vitesse se règlent
// dans l'application (DojoSettings). Logique pure, horloge passée en paramètre pour les tests.
import { loadCollection } from './collection';
import { POINTS_PER_EVOLUTION, scoreForStage, stageForScore } from './evolution';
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
  /** Jours de repos sans aucune perte. */
  graceDays: number;
  /** Évolutions perdues par jour une fois le délai passé (0 : jamais). */
  stagesPerDay: number;
}

/** Réglage de départ : au moins une partie tous les 3 jours, puis une évolution perdue par jour. */
export const DEFAULT_DECAY: DecaySettings = { graceDays: 3, stagesPerDay: 1 };
export const GRACE_CHOICES = [1, 2, 3, 4, 5, 7] as const;
export const RATE_CHOICES = [0, 0.5, 1, 2, 3] as const;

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
  return {
    graceDays: typeof saved.graceDays === 'number' ? saved.graceDays : DEFAULT_DECAY.graceDays,
    stagesPerDay: typeof saved.stagesPerDay === 'number' ? saved.stagesPerDay : DEFAULT_DECAY.stagesPerDay,
  };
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

/** Points d'évolution aujourd'hui, une fois la régression appliquée. */
export function decayedXp(entry: DojoEntry, now: number, settings: DecaySettings): number {
  const idleDays = Math.max(0, (now - entry.last) / DAY_MS);
  const lost = Math.max(0, idleDays - settings.graceDays) * settings.stagesPerDay * POINTS_PER_EVOLUTION;
  return Math.max(0, Math.round(entry.xp - lost));
}

export type Mood = 'fit' | 'tired' | 'fading';

export interface DojoStatus {
  xp: number;
  stage: number;
  /** Jours de repos restants avant de régresser (0 : il régresse déjà). */
  daysLeft: number;
  /** En forme, fatigué (dernier jour avant de régresser), ou en train de régresser. */
  mood: Mood;
  /** Énergie avant de régresser, de 1 (il vient de jouer) à 0 (il régresse). */
  energy: number;
  /** Évolutions perdues depuis la dernière fois qu'on l'a vu. */
  lostSinceSeen: number;
  seen: number;
}

export function dojoStatus(state: DojoState, id: string, now: number, settings: DecaySettings): DojoStatus {
  const entry = entryOf(state, id, now);
  const xp = decayedXp(entry, now, settings);
  const stage = stageForScore(xp, STAGES);
  const idleDays = (now - entry.last) / DAY_MS;
  const left = settings.graceDays - idleDays;
  let mood: Mood = 'fit';
  if (settings.stagesPerDay > 0 && left <= 0) mood = xp > 0 ? 'fading' : 'tired';
  else if (settings.stagesPerDay > 0 && left <= 1) mood = 'tired';
  return {
    xp,
    stage,
    daysLeft: Math.max(0, Math.ceil(left)),
    mood,
    energy: settings.stagesPerDay > 0 ? Math.max(0, Math.min(1, left / Math.max(settings.graceDays, 0.5))) : 1,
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
  if (status.mood === 'fading') return 'Il régresse !';
  if (status.mood === 'tired') return status.xp === 0 ? 'Il t’attend' : 'Joue vite !';
  return 'En forme';
}
