// Pseudo du joueur, retenu d'une partie à l'autre pour enregistrer les scores sans le redemander.
const STORAGE_KEY = 'multifusion_player_name';

export function loadPlayerName(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function savePlayerName(name: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, name);
  } catch {
    // stockage indisponible (navigation privée) : le pseudo vaut pour la session
  }
}
