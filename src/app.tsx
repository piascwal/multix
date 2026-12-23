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
import { dojoStatus, loadDecaySettings, loadDojo, markSeen, recordDojoGame, type DojoStatus } from './game/multimon/dojo';
import { MULTIMONS, multimonById, type MultimonInfo } from './game/multimon/roster';
import { BONUS_MAX_GAIN, BONUS_MULTIPLIER, bonusGoal, bonusQuestions, type Fact } from './game/facts';
import type { GameEvolution } from './components/Results';
import { SoloHub } from './components/solo/SoloHub';
import { RegressionOverlay, type Regression } from './components/solo/RegressionOverlay';
import { AdventureFlow } from './components/adventure/AdventureFlow';
import { Team } from './components/adventure/Team';
import { Backdrop } from './components/scene/Backdrop';
import { zoneOf } from './game/adventure/levels';
import { ALL_TABLES } from './game/tables';

type Screen =
  | 'mode-select'
  | 'solo-hub'
  | 'solo-home'
  | 'adventure'
  | 'leaderboard'
  | 'game'
  | 'results'
  | 'duel-setup'
  | 'duel-game'
  | 'duel-results'
  | 'duel-net';


/** Décor derrière les écrans qui n'ont pas le leur. */
const BACKDROPS: Partial<Record<Screen, string>> = {
  leaderboard: 'prairie',
  'duel-setup': 'orage',
  'duel-game': 'orage',
  'duel-results': 'orage',
  'duel-net': 'lagon',
};

/** Évolution actuelle et forme de chaque multimon du dojo. */
function dojoStatuses(): Record<string, DojoStatus> {
  const now = Date.now();
  const state = loadDojo(now);
  const settings = loadDecaySettings();
  return Object.fromEntries(MULTIMONS.map((m) => [m.id, dojoStatus(state, m.id, now, settings)]));
}

/** Multimon qui ont perdu des évolutions depuis la dernière visite. */
function regressionsOf(statuses: Record<string, DojoStatus>): Regression[] {
  return MULTIMONS.filter((m) => statuses[m.id]!.lostSinceSeen > 0).map((m) => ({
    multimon: m,
    from: statuses[m.id]!.seen,
    to: statuses[m.id]!.stage,
  }));
}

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
  const [dojo, setDojo] = useState<Record<string, DojoStatus>>({});
  const [regressions, setRegressions] = useState<Regression[]>([]);
  const [bonusFacts, setBonusFacts] = useState<Fact[] | null>(null);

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

  /** Entrée au dojo : état de chaque multimon, et annonce de ceux qui ont régressé. */
  function openDojo(): void {
    const statuses = dojoStatuses();
    setDojo(statuses);
    setRegressions(regressionsOf(statuses));
    setScreen('solo-home');
  }

  function closeRegressions(train: MultimonInfo | null): void {
    markSeen(loadDojo(Date.now()), Date.now(), loadDecaySettings());
    setRegressions([]);
    if (train) setMultimon(train);
  }

  /** Lance une partie du dojo (ou un niveau bonus) avec le multimon choisi, là où il en est. */
  function startDojoGame(facts: Fact[] | null, chosen: MultimonInfo = multimon): void {
    setMultimon(chosen);
    chooseMultimon(chosen.id);
    setDojo(dojoStatuses());
    setBonusFacts(facts);
    unlockAudio();
    play('game');
  }

  function handleStart(): void {
    startDojoGame(null);
  }

  function handleViewLeaderboard(): void {
    setLeaderboardScope(tables.size === 1 ? Array.from(tables)[0]! : 'general');
    setScreen('leaderboard');
  }

  function handleGameEnd(result: GameResult): void {
    const gain = bonusFacts
      ? recordDojoGame(multimon.id, result.score, Date.now(), loadDecaySettings(), BONUS_MULTIPLIER, BONUS_MAX_GAIN)
      : recordDojoGame(multimon.id, result.score, Date.now(), loadDecaySettings());
    const previousBest = recordStage(multimon.id, gain.to);
    setEvolution({ multimon, from: gain.from, reached: gain.to, points: gain.after, gained: gain.after - gain.before, previousBest });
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

  const backdrop = screen === 'results' || screen === 'solo-home' ? zoneOf(multimon.id) : BACKDROPS[screen];

  return (
    <>
      {effectsLayer.layer}
      <div id="app">
        {backdrop && <Backdrop key={backdrop} zone={backdrop} horizon={0.42} />}
        {screen === 'mode-select' && (
          <ModeSelect
            onSelectNet={() => play('duel-net')}
            onSelectSolo={() => setScreen('solo-hub')}
            onSelectDuel={() => setScreen('duel-setup')}
            onViewLeaderboard={handleViewLeaderboard}
          />
        )}

        {screen === 'solo-hub' && (
          <SoloHub onAdventure={() => setScreen('adventure')} onDojo={openDojo} onBack={() => setScreen('mode-select')} />
        )}

        {screen === 'adventure' && (
          <AdventureFlow effects={effectsLayer} onPlay={demanderPleinEcran} onExit={() => setScreen('solo-hub')} />
        )}

        {screen === 'solo-home' && regressions.length > 0 && <RegressionOverlay regressions={regressions} onDone={closeRegressions} />}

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
            dojo={dojo}
            onStart={handleStart}
            onBack={() => setScreen('solo-hub')}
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
            baseScore={dojo[multimon.id]?.xp ?? 0}
            questions={bonusFacts ? bonusQuestions(bonusFacts) : null}
            goal={bonusFacts ? { correct: bonusGoal(bonusFacts), timeMs: gameMode === 'classic' ? 60000 : 30000 } : null}
            tag={bonusFacts ? `Niveau bonus · évolution x${BONUS_MULTIPLIER}` : undefined}
            zoneId={zoneOf(multimon.id)}
            team={<Team multimon={multimon} stage={dojo[multimon.id]?.stage} />}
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
            bonus={bonusFacts !== null}
            team={dojoStatuses()}
            onMenu={() => setScreen('solo-hub')}
            onReplay={(m) => startDojoGame(null, m ?? multimon)}
            // pas de niveau bonus enchaîné sur un niveau bonus
            onBonus={bonusFacts ? undefined : (facts) => startDojoGame(facts)}
            onTrain={(table) => {
              setTables(new Set([table]));
              startDojoGame(null);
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
