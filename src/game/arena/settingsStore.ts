import { DEFAULT_SETTINGS, parseSettings, type DuelSettings } from './settings';

const STORAGE_KEY = 'multifusion_duel_settings';

/** Derniers réglages de duel choisis sur cet appareil (local comme en réseau). */
export function loadDuelSettings(): DuelSettings {
  try {
    return parseSettings(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')) ?? DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveDuelSettings(settings: DuelSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // stockage indisponible : les réglages valent pour cette session
  }
}
