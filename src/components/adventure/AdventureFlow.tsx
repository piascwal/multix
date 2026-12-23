import { useState } from 'preact/hooks';
import { LEVELS, ZONES, companionFor, starsFor, type Level } from '../../game/adventure/levels';
import { loadAdventure, saveAdventure, winLevel, type AdventureProgress } from '../../game/adventure/progress';
import { unlockAudio } from '../../game/audio';
import { recordStage } from '../../game/multimon/collection';
import type { AnswerMode, GameResult } from '../../game/types';
import { Game, type GameEffects } from '../Game';
import { AdventureMap, type Celebration } from './AdventureMap';
import { LevelIntro } from './LevelIntro';
import { LevelOutcome, bestBefore } from './LevelOutcome';
import { Party } from './WorldArt';
import { MultimonAvatar } from '../multimon/MultimonAvatar';
import { growthScale } from '../../game/multimon/growth';
import { multimonById } from '../../game/multimon/roster';

interface AdventureFlowProps {
  effects: GameEffects & { launchConfetti: () => void };
  /** Passe en plein écran au lancement d'un niveau. */
  onPlay: () => void;
  onExit: () => void;
}

/** Le dresseur et son compagnon, présents pendant la partie. */
function Team({ level, stars }: { level: Level; stars: readonly number[] }) {
  const buddy = companionFor(stars, level);
  return (
    <Party
      size={buddy ? growthScale(buddy.multimonId, buddy.stage) : undefined}
      companion={buddy && <MultimonAvatar multimon={multimonById(buddy.multimonId)!} stage={buddy.stage} />}
    />
  );
}

interface Played {
  result: GameResult;
  stars: number;
  firstWin: boolean;
  previousBest: number;
}

/**
 * Le mode Aventure : carte, présentation du niveau, partie, puis bilan du niveau et retour animé sur la
 * carte. Rendu sans enveloppe : l'écran de partie reste un enfant direct de #app (voir play.css).
 */
export function AdventureFlow({ effects, onPlay, onExit }: AdventureFlowProps) {
  const [progress, setProgress] = useState<AdventureProgress>(loadAdventure);
  const [screen, setScreen] = useState<'map' | 'play' | 'outcome'>('map');
  const [picked, setPicked] = useState<number | null>(null);
  const [round, setRound] = useState(0);
  const [played, setPlayed] = useState<Played | null>(null);
  const [celebration, setCelebration] = useState<Celebration | null>(null);
  const level = picked === null ? null : LEVELS[picked]!;

  function update(next: AdventureProgress): void {
    setProgress(next);
    saveAdventure(next);
  }

  function start(): void {
    unlockAudio();
    onPlay();
    setRound((r) => r + 1);
    setScreen('play');
  }

  function finish(result: GameResult): void {
    if (!level) return;
    const won = result.goalReached === true;
    const stars = won ? starsFor(result.questionsTotal - result.questionsCorrect) : 0;
    const firstWin = won && !(progress.stars[level.index]! > 0);
    const previousBest = bestBefore(level);
    if (won) update(winLevel(progress, level.index, stars));
    if (firstWin) recordStage(ZONES[level.zone]!.multimonId, level.step);
    setPlayed({ result, stars, firstWin, previousBest });
    setScreen('outcome');
  }

  function backToMap(): void {
    if (level && played && played.stars > 0) setCelebration({ level: level.index, stars: played.stars, advance: played.firstWin });
    else setCelebration(null);
    setPicked(null);
    setScreen('map');
  }

  if (screen === 'play' && level)
    return (
      <Game
        key={round}
        tables={new Set(level.tables)}
        answerMode={progress.answerMode}
        gameMode="timeattack"
        goal={{ correct: level.goal, timeMs: level.timeMs }}
        effects={effects}
        zoneId={ZONES[level.zone]!.id}
        team={<Team level={level} stars={progress.stars} />}
        onGameEnd={finish}
      />
    );

  if (screen === 'outcome' && level && played)
    return (
      <LevelOutcome
        key={round}
        level={level}
        result={played.result}
        stars={played.stars}
        firstWin={played.firstWin}
        previousBest={played.previousBest}
        onContinue={backToMap}
        onRetry={start}
        onConfetti={effects.launchConfetti}
      />
    );

  return (
    <>
      <AdventureMap
        key={celebration ? `c${celebration.level}-${round}` : 'map'}
        stars={progress.stars}
        answerMode={progress.answerMode}
        celebration={celebration}
        onAnswerModeChange={(answerMode: AnswerMode) => update({ ...progress, answerMode })}
        onPick={setPicked}
        onBack={onExit}
      />
      {level && <LevelIntro key={level.index} level={level} stars={progress.stars} onPlay={start} onClose={() => setPicked(null)} />}
    </>
  );
}
