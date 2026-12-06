import { codeDuLien } from '@piascwal/lan-kit';
import { useEffect, useState } from 'preact/hooks';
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
import { ArenaLocal } from './components/arena/ArenaLocal';
import { ArenaResults } from './components/arena/ArenaResults';
import type { ArenaResult } from './components/arena/arenaResult';
import { fightingStage } from './components/arena/MultimonPickRow';
import type { DuelSettings } from './game/arena/settings';
import { loadDuelSettings, saveDuelSettings } from './game/arena/settingsStore';
import { useEffectsLayer } from './useEffectsLayer';
import { loadPlayerName, savePlayerName } from './game/playerName';
import { demanderPleinEcran } from './fullscreen';
import { chooseMultimon, loadCollection, recordStage } from './game/multimon/collection';
import { stageForScore } from './game/multimon/evolution';
import { MULTIMONS, multimonById, type MultimonInfo } from './game/multimon/roster';
import type { GameEvolution } from './components/Results';

type Screen =
  | 'mode-select'
  | 'solo-home'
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
  const [answerMode, setAnswerMode] = useState<AnswerMode>('keyboard');
  const [gameMode, setGameMode] = useState<GameMode>('timeattack');
  const [playerName, setPlayerName] = useState(loadPlayerName);
  const [lastResult, setLastResult] = useState<GameResult | null>(null);
  const [leaderboardScope, setLeaderboardScope] = useState<LeaderboardScope>('general');
  const [multimon, setMultimon] = useState<MultimonInfo>(() => multimonById(loadCollection().chosen) ?? MULTIMONS[0]!);
  const [evolution, setEvolution] = useState<GameEvolution | null>(null);

  const [duelTables, setDuelTables] = useState<Set<number>>(new Set());
  const [player1Name, setPlayer1Name] = useState('');
  const [player2Name, setPlayer2Name] = useState('');
  const [duelResult, setDuelResult] = useState<DuelResult | null>(null);
  const [arenaResult, setArenaResult] = useState<ArenaResult | null>(null);
  const [duelSettings, setDuelSettings] = useState<DuelSettings>(loadDuelSettings);
  const [duelMultimons, setDuelMultimons] = useState<[MultimonInfo, MultimonInfo]>(() => [multimon, MULTIMONS[1]!]);

  const effectsLayer = useEffectsLayer();

  // Chaque écran commence en haut : sans ça, un appui en bas d'un menu laisse la partie défilée.
  useEffect(() => window.scrollTo(0, 0), [screen]);

  /** Lance un écran de partie : passe en plein écran au passage (appui de l'utilisateur). */
  function play(target: Screen): void {
    demanderPleinEcran();
    setScreen(target);
  }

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
    chooseMultimon(multimon.id);
    unlockAudio();
    play('game');
  }

  function handleViewLeaderboard(): void {
    setLeaderboardScope(tables.size === 1 ? Array.from(tables)[0]! : 'general');
    setScreen('leaderboard');
  }

  function handleGameEnd(result: GameResult): void {
    const reached = stageForScore(result.score, multimon.stages.length);
    setEvolution({ multimon, reached, previousBest: recordStage(multimon.id, reached) });
    setLastResult(result);
    setScreen('results');
  }

  function handleStartDuel(p1: string, p2: string): void {
    setPlayer1Name(p1);
    setPlayer2Name(p2);
    unlockAudio();
    play('duel-game');
  }

  function handleDuelEnd(result: DuelResult): void {
    setDuelResult(result);
    setArenaResult(null);
    setScreen('duel-results');
  }

  function handleArenaEnd(result: ArenaResult): void {
    setArenaResult(result);
    setDuelResult(null);
    setScreen('duel-results');
  }

  function changeDuelSettings(settings: DuelSettings): void {
    setDuelSettings(settings);
    saveDuelSettings(settings);
  }

  return (
    <>
      {effectsLayer.layer}
      <div id="app">
        {screen === 'mode-select' && (
          <ModeSelect
            onSelectNet={() => play('duel-net')}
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
            multimon={multimon}
            onMultimonChange={setMultimon}
            onStart={handleStart}
            onBack={() => setScreen('mode-select')}
          />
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
            onSaveName={(name) => {
              setPlayerName(name);
              savePlayerName(name);
            }}
            onMenu={() => setScreen('mode-select')}
            onReplay={() => play('game')}
            onTrain={(table) => {
              setTables(new Set([table]));
              play('game');
            }}
          />
        )}

        {screen === 'duel-setup' && (
          <DuelSetup
            tables={duelTables}
            onToggleTable={toggleDuelTable}
            defaultPlayer1Name={player1Name}
            defaultPlayer2Name={player2Name}
            settings={duelSettings}
            onSettingsChange={changeDuelSettings}
            multimons={duelMultimons}
            onMultimonsChange={setDuelMultimons}
            onStart={handleStartDuel}
            onBack={() => setScreen('mode-select')}
          />
        )}

        {screen === 'duel-net' && (
          <NetDuel
            defaultName={playerName}
            initialCode={inviteCode}
            effects={effectsLayer}
            onNameChange={(name) => {
              setPlayerName(name);
              savePlayerName(name);
            }}
            onExit={() => setScreen('mode-select')}
            multimon={multimon}
            onMultimonChange={(m) => {
              setMultimon(m);
              chooseMultimon(m.id);
            }}
          />
        )}

        {screen === 'duel-game' && duelSettings.mode !== 'timeattack' && (
          <DuelGame
            tables={duelTables}
            player1Name={player1Name}
            player2Name={player2Name}
            target={duelSettings.length}
            effects={effectsLayer}
            onDuelEnd={handleDuelEnd}
            combat={
              duelSettings.mode === 'combat'
                ? {
                    fighters: [
                      { name: player1Name, multimon: duelMultimons[0], stage: fightingStage(duelMultimons[0].id) },
                      { name: player2Name, multimon: duelMultimons[1], stage: fightingStage(duelMultimons[1].id) },
                    ],
                    hp: duelSettings.length,
                    onEnd: handleArenaEnd,
                  }
                : undefined
            }
          />
        )}

        {screen === 'duel-game' && duelSettings.mode === 'timeattack' && (
          <ArenaLocal
            tables={duelTables}
            settings={duelSettings}
            players={[
              { name: player1Name, multimon: duelMultimons[0], stage: fightingStage(duelMultimons[0].id) },
              { name: player2Name, multimon: duelMultimons[1], stage: fightingStage(duelMultimons[1].id) },
            ]}
            effects={effectsLayer}
            onEnd={handleArenaEnd}
          />
        )}

        {screen === 'duel-results' && duelResult && (
          <DuelResults
            result={duelResult}
            onMenu={() => setScreen('mode-select')}
            onReplay={() => play('duel-game')}
          />
        )}

        {screen === 'duel-results' && arenaResult && (
          <ArenaResults result={arenaResult} onMenu={() => setScreen('mode-select')} onReplay={() => play('duel-game')} />
        )}
      </div>
    </>
  );
}
