import { useEffect, useRef, useState } from 'preact/hooks';
import { commitScoreToLeaderboard, getLeaderboardKey, loadLeaderboard, renameLeaderboardEntry } from '../game/leaderboard';
import type { GameResult, LeaderboardEntry } from '../game/types';
import { BadgesGrid } from './BadgesGrid';
import { Icon } from './Icon';
import { chestImage } from '../game/adventure/worldImages';
import { LeaderboardTable } from './LeaderboardTable';
import { ReviewPanel } from './ReviewPanel';
import { EvolutionReveal } from './multimon/EvolutionReveal';
import type { MultimonInfo } from '../game/multimon/roster';
import type { DojoStatus } from '../game/multimon/dojo';
import type { Fact } from '../game/facts';
import { TeamRow } from './solo/TeamRow';

/** Évolution du multimon pendant la partie, révélée en fin de partie. */
export interface GameEvolution {
  multimon: MultimonInfo;
  /** Évolution au début de la partie (le dojo garde les évolutions d'une partie à l'autre). */
  from: number;
  reached: number;
  /** Points d'évolution après la partie, et gagnés pendant. */
  points: number;
  gained: number;
  previousBest: number;
}

interface ResultsProps {
  result: GameResult;
  evolution?: GameEvolution | null;
  defaultPlayerName: string;
  onLaunchConfetti: () => void;
  onSaveName: (name: string) => void;
  /** Partie jouée en niveau bonus : pas de classement. */
  bonus?: boolean;
  /** Forme de chaque multimon du dojo, pour rejouer avec un autre. */
  team?: Record<string, DojoStatus>;
  onMenu: () => void;
  /** Rejoue (avec un autre multimon si on en choisit un). */
  onReplay: (multimon?: MultimonInfo) => void;
  /** Niveau bonus sur les calculs à travailler, proposé par le bilan (absent après un niveau bonus). */
  onBonus?: ((facts: Fact[]) => void) | undefined;
  /** Rejoue sur une seule table, proposée par le bilan. */
  onTrain: (table: number) => void;
}

interface Saved {
  key: string;
  entryId: string;
  entries: LeaderboardEntry[];
}

/** Nom donné au score quand aucun pseudo n'a encore été saisi. */
const DEFAULT_NAME = 'Joueur';

/**
 * Fin de partie : le score est ajouté tout de suite au classement sous le dernier pseudo (ou « Joueur »).
 * Sa ligne clignote et porte un crayon pour mettre le nom de celui qui vient de jouer.
 */
export function Results(props: ResultsProps) {
  const { result, evolution = null, defaultPlayerName, onLaunchConfetti, onSaveName, onMenu, onReplay, onBonus, onTrain, bonus = false } = props;
  const [saved, setSaved] = useState<Saved | null>(null);
  const savedFor = useRef<GameResult | null>(null);

  useEffect(() => {
    if (result.isNewRecord) onLaunchConfetti();
    if (savedFor.current === result || bonus) return;
    savedFor.current = result;
    const key = getLeaderboardKey(result.gameMode, result.boardScope);
    const name = defaultPlayerName.trim() || DEFAULT_NAME;
    const entry = commitScoreToLeaderboard(key, { name, score: result.score, combo: result.maxCombo });
    setSaved({ key, entryId: entry.id, entries: loadLeaderboard(key) });
    // ne se relance qu'à l'arrivée sur un nouveau résultat
  }, [result]);

  function rename(name: string): void {
    if (!saved) return;
    onSaveName(name);
    setSaved({ ...saved, entries: renameLeaderboardEntry(saved.key, saved.entryId, name) });
  }

  const precision = result.questionsTotal > 0 ? Math.round((result.questionsCorrect / result.questionsTotal) * 100) : 0;
  const modeLabel = result.gameMode === 'timeattack' ? 'Time Attack' : 'Classique';
  const scopeLabel = result.boardScope === 'general' ? modeLabel : `${modeLabel} · table de ${result.boardScope}`;

  return (
    <section class="screen active results">
      <div class="result-header">
        <h2>
          <Icon name="flag-checkered" /> {bonus ? 'Niveau bonus terminé !' : 'Partie terminée !'}
        </h2>
        {bonus && chestImage('open') && <img class="result-chest" src={chestImage('open')} alt="" draggable={false} />}
        <div class="final-score">{result.score}</div>
        <div class="result-stats">
          <div class="result-stat">
            <div class="num">{result.maxCombo}</div>
            <div class="lbl">Combo max</div>
          </div>
          <div class="result-stat">
            <div class="num">
              {result.questionsCorrect}/{result.questionsTotal}
            </div>
            <div class="lbl">Bonnes réponses</div>
          </div>
          <div class="result-stat">
            <div class="num">{precision}%</div>
            <div class="lbl">Précision</div>
          </div>
        </div>
      </div>

      {evolution && (
        <EvolutionReveal
          multimon={evolution.multimon}
          score={evolution.points}
          from={evolution.from}
          gained={evolution.gained}
          reached={evolution.reached}
          previousBest={evolution.previousBest}
          onFinalForm={onLaunchConfetti}
        />
      )}

      <ReviewPanel answers={result.answers} onTrain={onTrain} {...(onBonus ? { onBonus } : {})} />

      {result.badges.length > 0 && (
        <div class="panel">
          <BadgesGrid badges={result.badges} />
        </div>
      )}

      {saved && (
        <div class="panel">
          <div class="section-label">
            <Icon name="trophy" /> Classement <span style={{ color: 'var(--gold)', marginLeft: '6px' }}>{scopeLabel}</span>
          </div>
          <LeaderboardTable entries={saved.entries} highlightId={saved.entryId} onRename={rename} />
        </div>
      )}

      {props.team && evolution && <TeamRow team={props.team} current={evolution.multimon.id} onPick={onReplay} />}

      <div class="result-actions">
        <button type="button" class="btn-secondary btn-icon-text" onClick={onMenu}>
          <Icon name="house" /> Menu
        </button>
        <button type="button" class="btn-primary btn-icon-text" onClick={() => onReplay()}>
          <Icon name="arrow-clockwise" /> Rejouer
        </button>
      </div>
    </section>
  );
}
