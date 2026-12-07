// Collection du joueur, gardée sur l'appareil : le multimon choisi et, pour chacun, la plus haute
// évolution jamais atteinte (les évolutions découvertes, montrées dans le choix du multimon).

const STORAGE_KEY = 'multifusion_multimon';

export interface MultimonCollection {
  chosen: string | null;
  /** Plus haute évolution atteinte par multimon (absent : jamais joué). */
  best: Record<string, number>;
}

export function loadCollection(): MultimonCollection {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<MultimonCollection>) : {};
    return {
      chosen: typeof parsed.chosen === 'string' ? parsed.chosen : null,
      best: parsed.best && typeof parsed.best === 'object' ? parsed.best : {},
    };
  } catch {
    return { chosen: null, best: {} };
  }
}

function save(collection: MultimonCollection): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(collection));
  } catch {
    // stockage indisponible (navigation privée) : la collection vaut pour cette session
  }
}

export function chooseMultimon(id: string): void {
  save({ ...loadCollection(), chosen: id });
}

/** Plus haute évolution découverte (-1 si ce multimon n'a jamais joué). */
export function bestStage(collection: MultimonCollection, id: string): number {
  return collection.best[id] ?? -1;
}

/**
 * Enregistre l'évolution atteinte en fin de partie. Renvoie le record d'avant, pour savoir quelles
 * évolutions sont découvertes pour la première fois.
 */
export function recordStage(id: string, stage: number): number {
  const collection = loadCollection();
  const previous = bestStage(collection, id);
  if (stage > previous) save({ ...collection, best: { ...collection.best, [id]: stage } });
  return previous;
}

/** Oublie les évolutions découvertes (réglages : repartir de zéro). Le multimon choisi est gardé. */
export function resetDiscoveries(): void {
  save({ ...loadCollection(), best: {} });
}
