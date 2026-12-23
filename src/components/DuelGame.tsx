import { Calcul } from './Calcul';
import './arena/arena.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import { playCorrectSound, playWrongSound } from '../game/audio';
import { tableDifficultyInfo } from '../game/difficulty';
import { checkDuelWinner, type DuelPlayer, type DuelResult } from '../game/duel';
import { generateDistractors, QuestionSupplier } from '../game/questions';
import { shuffle } from '../game/random';
import type { DifficultyTier } from '../game/types';
import { ArenaEngine } from '../game/arena/engine';
import type { ArenaResult } from './arena/arenaResult';
import type { LocalFighter } from './arena/ArenaLocal';
import { combatPops, HpGauge } from './arena/Gauges';
import type { PanelPop } from './arena/PacedPanel';
import { DuelQcmPanel } from './DuelQcmPanel';
import { Icon } from './Icon';

interface DuelEngine {
  supplier: QuestionSupplier;
  currentAnswer: number;
  roundWinner: DuelPlayer | null;
  scoreP1: number;
  scoreP2: number;
  shownAt: number;
  /** En combat : les multimons et leur vie. */
  arena: ArenaEngine | null;
  over: boolean;
}

/** Combat de multimon : les mêmes questions, le plus rapide attaque le multimon de l'autre. */
export interface DuelCombat {
  fighters: [LocalFighter, LocalFighter];
  hp: number;
  onEnd: (result: ArenaResult) => void;
}

interface DuelGameProps {
  tables: ReadonlySet<number>;
  player1Name: string;
  player2Name: string;
  /** Bonnes réponses pour gagner. */
  target: number;
  effects: { flashScreen: (color: 'green' | 'red') => void };
  onDuelEnd: (result: DuelResult) => void;
  combat?: DuelCombat | undefined;
}

export function DuelGame({ tables, player1Name, player2Name, target, effects, onDuelEnd, combat }: DuelGameProps) {
  const engineRef = useRef<DuelEngine | null>(null);
  function getEngine(): DuelEngine {
    if (!engineRef.current) {
      engineRef.current = {
        supplier: new QuestionSupplier(Array.from(tables)),
        currentAnswer: 0,
        roundWinner: null,
        scoreP1: 0,
        scoreP2: 0,
        shownAt: 0,
        arena: combat
          ? new ArenaEngine(
              { mode: 'combat', length: combat.hp },
              combat.fighters.map((f) => ({ multimonId: f.multimon.id, stage: f.stage, handicapMs: 0 })),
            )
          : null,
        over: false,
      };
    }
    return engineRef.current;
  }

  const [questionText, setQuestionText] = useState('');
  const [questionKey, setQuestionKey] = useState(0);
  const [difficultyTag, setDifficultyTag] = useState<{ tier: DifficultyTier; text: string }>({ tier: 'easy', text: '' });
  const [options, setOptions] = useState<number[]>([]);
  const [wrongP1, setWrongP1] = useState<Set<number>>(new Set());
  const [wrongP2, setWrongP2] = useState<Set<number>>(new Set());
  const [roundWinner, setRoundWinner] = useState<DuelPlayer | null>(null);
  const [scoreP1, setScoreP1] = useState(0);
  const [scoreP2, setScoreP2] = useState(0);
  const [pops, setPops] = useState<Map<number, PanelPop>>(new Map());

  function nextQuestion(): void {
    const engine = getEngine();
    const q = engine.supplier.next();
    const correct = q.table * q.multiplier;
    engine.currentAnswer = correct;
    engine.roundWinner = null;
    engine.shownAt = performance.now();

    setQuestionText(`${q.table} × ${q.multiplier}`);
    setQuestionKey((k) => k + 1);
    const diff = tableDifficultyInfo(q.table);
    setDifficultyTag({ tier: diff.tier, text: `Table ${q.table} · ${diff.label}` });

    const distractors = generateDistractors(q.table, q.multiplier, correct);
    setOptions(shuffle([correct, ...distractors]));
    setWrongP1(new Set());
    setWrongP2(new Set());
    setRoundWinner(null);
  }

  function handleGuess(player: DuelPlayer, value: number): void {
    const engine = getEngine();
    if (engine.roundWinner !== null || engine.over) return; // manche déjà décidée, clic tardif ignoré

    if (value !== engine.currentAnswer) {
      playWrongSound();
      if (player === 1) setWrongP1((prev) => new Set(prev).add(value));
      else setWrongP2((prev) => new Set(prev).add(value));
      if (engine.arena?.answer(player - 1, false, 0)) afterCombatEvent(engine);
      return;
    }

    if (engine.arena) {
      engine.roundWinner = player;
      engine.arena.answer(player - 1, true, performance.now() - engine.shownAt);
      playCorrectSound(1);
      effects.flashScreen('green');
      setRoundWinner(player);
      if (!afterCombatEvent(engine)) setTimeout(nextQuestion, 900);
      return;
    }

    engine.roundWinner = player;
    if (player === 1) engine.scoreP1++;
    else engine.scoreP2++;

    playCorrectSound(1);
    effects.flashScreen('green');
    setRoundWinner(player);
    setScoreP1(engine.scoreP1);
    setScoreP2(engine.scoreP2);

    const winner = checkDuelWinner({ player1: engine.scoreP1, player2: engine.scoreP2 }, target);
    setTimeout(() => {
      if (winner) {
        onDuelEnd({ winner, scoreP1: engine.scoreP1, scoreP2: engine.scoreP2, player1Name, player2Name });
      } else {
        nextQuestion();
      }
    }, 900);
  }

  /** Anime le dernier coup ; si un multimon est K.O., termine le combat (renvoie vrai). */
  function afterCombatEvent(engine: DuelEngine): boolean {
    const arena = engine.arena!;
    if (arena.lastEvent) setPops(combatPops(arena.lastEvent, Date.now()));
    if (!arena.isOver) return false;
    engine.over = true;
    const names = [player1Name, player2Name];
    const ranking = arena.ranking().map((r) => ({ name: names[r.player]!, detail: r.detail }));
    setTimeout(() => combat?.onEnd({ mode: 'combat', ranking }), 1200);
    return true;
  }

  useEffect(() => {
    nextQuestion();
  }, []);

  /** En-tête d'un joueur : son score en course, la vie de son multimon en combat. */
  function header(player: DuelPlayer, name: string, score: number) {
    const arena = getEngine().arena;
    const i = player - 1;
    const pop = pops.get(i);
    if (!arena || !combat) {
      return (
        <div class="duel-panel-header">
          <span class="duel-player-name">{name}</span>
          <span class="duel-player-score">
            {score} / {target}
          </span>
        </div>
      );
    }
    const f = arena.fighters[i]!;
    return (
      <div class="duel-panel-header duel-panel-header--hp">
        <span class="duel-player-name">{name}</span>
        <HpGauge multimon={combat.fighters[i]!.multimon} stage={f.stage} hp={f.hp} maxHp={f.maxHp} />
        {pop && (
          <div key={pop.key} class={`paced-pop paced-pop--${pop.tone}`}>
            {pop.text}
          </div>
        )}
      </div>
    );
  }

  const revealedCorrectValue = roundWinner !== null ? getEngine().currentAnswer : null;

  return (
    <section class="screen active play-screen">
      <h1 class="neon-title play-title">
        <Icon name="sword" /> {combat ? 'COMBAT' : 'DUEL'}
      </h1>

      <div class="duel-arena">
        {/* Joueur 2 : en haut du téléphone, retourné à 180° pour lui apparaître à l'endroit
            depuis sa position, face au joueur 1. */}
        <div class={`duel-panel duel-panel--rotated${roundWinner === 2 ? ' duel-winner' : ''}`}>
          {header(2, player2Name, scoreP2)}
          <DuelQcmPanel
            options={options}
            wrongAttempts={wrongP2}
            revealedCorrectValue={revealedCorrectValue}
            onAnswer={(v) => handleGuess(2, v)}
          />
        </div>

        {/* Question dupliquée et collée : une copie retournée pour le joueur du haut,
            une copie normale pour le joueur du bas, chacun la lit dans le bon sens. */}
        <div class="duel-question-strip">
          <div class="duel-question-bar duel-question-bar--rotated">
            <div key={`top-${questionKey}`} class="question-display pop">
              <Calcul text={questionText} />
            </div>
            <div class={`difficulty-tag diff-${difficultyTag.tier}`}>{difficultyTag.text}</div>
          </div>
          <div class="duel-question-bar">
            <div key={`bottom-${questionKey}`} class="question-display pop">
              <Calcul text={questionText} />
            </div>
            <div class={`difficulty-tag diff-${difficultyTag.tier}`}>{difficultyTag.text}</div>
          </div>
        </div>

        {/* Joueur 1 : en bas du téléphone, orientation normale. */}
        <div class={`duel-panel${roundWinner === 1 ? ' duel-winner' : ''}`}>
          {header(1, player1Name, scoreP1)}
          <DuelQcmPanel
            options={options}
            wrongAttempts={wrongP1}
            revealedCorrectValue={revealedCorrectValue}
            onAnswer={(v) => handleGuess(1, v)}
          />
        </div>
      </div>
    </section>
  );
}
