import { codeDuLien } from '@piascwal/lan-kit';
import { useState } from 'preact/hooks';
import { unlockAudio } from './game/audio';
import type { DuelResult } from './game/duel';
import type { AnswerMode, GameMode, GameResult, LeaderboardScope } from './game/types';
import { ModeSelect } from './components/ModeSelect';
import { SoloSetup } from './components/setup/SoloSetup';
import { LeaderboardMenuScreen } from './components/LeaderboardMenuScreen';
import { Game } from './components/Game';
import { Results } from './components/Results';
import { DuelSetup } from './components/DuelSetup';
import { DuelGame } from './components/DuelGame';
import { DuelResults } from './components/DuelResults';
import { NetDuel } from './components/NetDuel';
import { useEffectsLayer } from './useEffectsLayer';
import { MultimonSelect } from './components/multimon/MultimonSelect';
import { chooseMultimon, recordStage } from './game/multimon/collection';
import { stageForScore } from './game/multimon/evolution';
import type { MultimonInfo } from './game/multimon/roster';
import type { GameEvolution } from './components/Results';

type Screen =
  | 'mode-select'
  | 'solo-home'
  | 'multimon'
  | 'leaderboard'
  | 'game'
  | 'results'
  | 'duel-setup'
  | 'duel-game'
  | 'duel-results'
  | 'duel-net';

const ALL_TABLES = new Set(Array.from({ length: 11 }, (_, i) => i + 2));

/** Un lien d'invitation (`#salon=CODE`) ouvre directement le duel en réseau sur ce salon. */
function readInviteCode(): string | null {
  const code = codeDuLien(location.hash);
  if (code) history.replaceState(null, '', location.pathname + location.search);
  return code;
}

export function App() {
  const [inviteCode] = useState(readInviteCode);
  const [screen, setScreen] = useState<Screen>(inviteCode ? 'duel-net' : 'mode-select');
  const [tables, setTables] = useState<Set<number>>(new Set());
  const [answerMode, setAnswerMode] = useState<AnswerMode>('qcm');
  const [gameMode, setGameMode] = useState<GameMode>('classic');
  const [playerName, setPlayerName] = useState('');
  const [lastResult, setLastResult] = useState<GameResult | null>(null);
  const [leaderboardScope, setLeaderboardScope] = useState<LeaderboardScope>('general');
  const [multimon, setMultimon] = useState<MultimonInfo | null>(null);
  const [evolution, setEvolution] = useState<GameEvolution | null>(null);

  const [duelTables, setDuelTables] = useState<Set<number>>(new Set());
  const [player1Name, setPlayer1Name] = useState('');
  const [player2Name, setPlayer2Name] = useState('');
  const [duelResult, setDuelResult] = useState<DuelResult | null>(null);

  const effectsLayer = useEffectsLayer();

  function toggleTable(table: number): void {
    setTables((prev) => {
      const next = new Set(prev);
      if (next.has(table)) next.delete(table);
      else next.add(table);
      return next;
    });
  }

  function selectAll(currentlyAllSelected: boolean): void {
    setTables(currentlyAllSelected ? new Set() : new Set(ALL_TABLES));
  }

  function toggleDuelTable(table: number): void {
    setDuelTables((prev) => {
      const next = new Set(prev);
      if (next.has(table)) next.delete(table);
      else next.add(table);
      return next;
    });
  }

  function handleStart(): void {
    // le choix du multimon est une étape à part, entre le réglage de la partie et la partie
    setScreen('multimon');
  }

  function handleMultimonChosen(chosen: MultimonInfo): void {
    chooseMultimon(chosen.id);
    setMultimon(chosen);
    unlockAudio();
    setScreen('game');
  }

  function handleViewLeaderboard(): void {
    setLeaderboardScope(tables.size === 1 ? Array.from(tables)[0]! : 'general');
    setScreen('leaderboard');
  }

  function handleGameEnd(result: GameResult): void {
    if (multimon) {
      const reached = stageForScore(result.score, multimon.stages.length);
      setEvolution({ multimon, reached, previousBest: recordStage(multimon.id, reached) });
    } else setEvolution(null);
    setLastResult(result);
    setScreen('results');
  }

  function handleStartDuel(p1: string, p2: string): void {
    setPlayer1Name(p1);
    setPlayer2Name(p2);
    unlockAudio();
    setScreen('duel-game');
  }

  function handleDuelEnd(result: DuelResult): void {
    setDuelResult(result);
    setScreen('duel-results');
  }

  return (
    <>
      {effectsLayer.layer}
      <div id="app">
        {screen === 'mode-select' && (
          <ModeSelect
            onSelectSolo={() => setScreen('solo-home')}
            onSelectDuel={() => setScreen('duel-setup')}
            onViewLeaderboard={handleViewLeaderboard}
          />
        )}

        {screen === 'solo-home' && (
          <SoloSetup
            tables={tables}
            onToggleTable={toggleTable}
            onSelectAll={selectAll}
            answerMode={answerMode}
            onAnswerModeChange={setAnswerMode}
            gameMode={gameMode}
            onGameModeChange={setGameMode}
            onStart={handleStart}
            onBack={() => setScreen('mode-select')}
          />
        )}

        {screen === 'multimon' && (
          <MultimonSelect onConfirm={handleMultimonChosen} onBack={() => setScreen('solo-home')} />
        )}

        {screen === 'leaderboard' && (
          <LeaderboardMenuScreen initialScope={leaderboardScope} onBack={() => setScreen('mode-select')} />
        )}

        {screen === 'game' && (
          <Game
            tables={tables}
            answerMode={answerMode}
            gameMode={gameMode}
            multimon={multimon}
            effects={effectsLayer}
            onGameEnd={handleGameEnd}
          />
        )}

        {screen === 'results' && lastResult && (
          <Results
            result={lastResult}
            evolution={evolution}
            defaultPlayerName={playerName}
            onLaunchConfetti={effectsLayer.launchConfetti}
            onSaveName={setPlayerName}
            onMenu={() => setScreen('mode-select')}
            onReplay={() => setScreen('game')}
          />
        )}

        {screen === 'duel-setup' && (
          <DuelSetup
            tables={duelTables}
            onToggleTable={toggleDuelTable}
            defaultPlayer1Name={player1Name}
            defaultPlayer2Name={player2Name}
            onStart={handleStartDuel}
            onStartNetwork={() => setScreen('duel-net')}
            onBack={() => setScreen('mode-select')}
          />
        )}

        {screen === 'duel-net' && (
          <NetDuel
            tables={duelTables}
            defaultName={player1Name}
            initialCode={inviteCode}
            effects={effectsLayer}
            onNameChange={setPlayer1Name}
            onExit={() => setScreen('duel-setup')}
          />
        )}

        {screen === 'duel-game' && (
          <DuelGame
            tables={duelTables}
            player1Name={player1Name}
            player2Name={player2Name}
            effects={effectsLayer}
            onDuelEnd={handleDuelEnd}
          />
        )}

        {screen === 'duel-results' && duelResult && (
          <DuelResults
            result={duelResult}
            onMenu={() => setScreen('mode-select')}
            onReplay={() => setScreen('duel-game')}
          />
        )}
      </div>
    </>
  );
}
