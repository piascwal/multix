import type { DuelMode } from '../../game/arena/settings';

/** Une ligne du classement de fin d'un duel Time Attack ou Combat. */
export interface ArenaRank {
  name: string;
  /** Détail affiché sous le nom : « 34 PV », « K.O. », « 12 s », « 8 bonnes réponses »… */
  detail: string;
}

export interface ArenaResult {
  mode: DuelMode;
  /** Du vainqueur au dernier. */
  ranking: ArenaRank[];
}
