import { useEffect, useRef, useState } from 'preact/hooks';
import { playCorrectSound, playWrongSound } from '../game/audio';
import { checkDuelWinner, type DuelPlayer, type DuelResult } from '../game/duel';
import { graceMs, parseGuestMessage, parseHostMessage, RoundReferee } from '../game/netDuel';
import { generateDistractors, QuestionSupplier } from '../game/questions';
import { shuffle } from '../game/random';
import type { NetLink } from './lobby';

/**
 * Déroulé d'un duel en réseau, vu d'un appareil. L'hôte est toujours le
 * joueur 1 et fait autorité ; l'invité (joueur 2) affiche ce qu'il reçoit.
 * Comme pour `DuelGame`, l'état mutable du moteur vit dans une ref, pour que
 * les messages réseau ne lisent jamais un état périmé.
 */

export interface NetQuestion {
  n: number;
  table: number;
  multiplier: number;
  options: number[];
}

export interface NetDuelState {
  phase: 'waiting' | 'playing' | 'results';
  names: [string, string];
  question: NetQuestion | null;
  wrong: ReadonlySet<number>;
  /** Bonne réponse donnée, en attente de l'arbitrage : les boutons sont figés. */
  answered: boolean;
  roundWinner: DuelPlayer | null;
  scores: [number, number];
  result: DuelResult | null;
}

interface Effects {
  flashScreen: (color: 'green' | 'red') => void;
}

const ROUND_PAUSE_MS = 900;

const initialState = (phase: NetDuelState['phase'], names: [string, string]): NetDuelState => ({
  phase,
  names,
  question: null,
  wrong: new Set(),
  answered: false,
  roundWinner: null,
  scores: [0, 0],
  result: null,
});

const resultOf = (winner: DuelPlayer, scores: [number, number], names: [string, string]): DuelResult => ({
  winner,
  scoreP1: scores[0],
  scoreP2: scores[1],
  player1Name: names[0],
  player2Name: names[1],
});

/** Joue la fin de manche localement : son et flash si c'est nous qui marquons. */
function celebrate(winner: DuelPlayer, me: DuelPlayer, effects: Effects): void {
  if (winner !== me) return;
  playCorrectSound(1);
  effects.flashScreen('green');
}

export function useNetDuelHost(link: NetLink, myName: string, tables: readonly number[], effects: Effects) {
  const names: [string, string] = [myName, link.peerName];
  const [state, setState] = useState<NetDuelState>(() => initialState('playing', names));
  const engine = useRef({
    supplier: new QuestionSupplier(tables),
    n: 0,
    correct: 0,
    shownAt: 0,
    scores: [0, 0] as [number, number],
    referee: null as RoundReferee | null,
    timer: undefined as ReturnType<typeof setTimeout> | undefined,
  }).current;

  function decide(winner: DuelPlayer): void {
    engine.scores = winner === 1 ? [engine.scores[0] + 1, engine.scores[1]] : [engine.scores[0], engine.scores[1] + 1];
    const scores = engine.scores;
    link.send({ t: 'round', n: engine.n, winner, scores });
    celebrate(winner, 1, effects);
    setState((s) => ({ ...s, roundWinner: winner, scores }));
    const champion = checkDuelWinner({ player1: scores[0], player2: scores[1] });
    engine.timer = setTimeout(() => {
      if (champion) setState((s) => ({ ...s, phase: 'results', result: resultOf(champion, scores, names) }));
      else nextQuestion();
    }, ROUND_PAUSE_MS);
  }

  function nextQuestion(): void {
    engine.referee?.dispose();
    const { table, multiplier } = engine.supplier.next();
    engine.n++;
    engine.correct = table * multiplier;
    const options = shuffle([engine.correct, ...generateDistractors(table, multiplier, engine.correct)]);
    engine.referee = new RoundReferee(graceMs(link.latencyMs), decide);
    engine.shownAt = performance.now();
    const question = { n: engine.n, table, multiplier, options };
    link.send({ t: 'question', ...question });
    setState((s) => ({ ...s, question, wrong: new Set(), answered: false, roundWinner: null }));
  }

  function start(): void {
    clearTimeout(engine.timer);
    engine.scores = [0, 0];
    link.send({ t: 'start', names });
    setState(initialState('playing', names));
    nextQuestion();
  }

  function answer(value: number): void {
    const referee = engine.referee;
    if (!referee || referee.isDecided) return;
    if (value !== engine.correct) {
      playWrongSound();
      setState((s) => ({ ...s, wrong: new Set(s.wrong).add(value) }));
      return;
    }
    referee.hostCorrect(performance.now() - engine.shownAt);
    setState((s) => ({ ...s, answered: true }));
  }

  useEffect(() => {
    link.listen((m) => {
      const g = parseGuestMessage(m);
      if (g && g.n === engine.n && g.value === engine.correct) engine.referee?.guestCorrect(g.reactionMs);
    });
    start();
    return () => {
      clearTimeout(engine.timer);
      engine.referee?.dispose();
    };
  }, []);

  return { state, answer, rematch: start };
}

export function useNetDuelGuest(link: NetLink, effects: Effects) {
  const [state, setState] = useState<NetDuelState>(() => initialState('waiting', [link.peerName, '']));
  const engine = useRef({
    n: -1,
    correct: 0,
    shownAt: 0,
    answered: false,
    timer: undefined as ReturnType<typeof setTimeout> | undefined,
  }).current;

  useEffect(() => {
    link.listen((m) => {
      const msg = parseHostMessage(m);
      if (!msg) return;
      if (msg.t === 'start') {
        clearTimeout(engine.timer);
        setState(initialState('playing', msg.names));
      } else if (msg.t === 'question') {
        clearTimeout(engine.timer);
        engine.n = msg.n;
        engine.correct = msg.table * msg.multiplier;
        engine.answered = false;
        engine.shownAt = performance.now();
        const { n, table, multiplier, options } = msg;
        setState((s) => ({
          ...s,
          phase: 'playing',
          question: { n, table, multiplier, options },
          wrong: new Set(),
          answered: false,
          roundWinner: null,
        }));
      } else if (msg.n === engine.n) {
        const { winner, scores } = msg;
        celebrate(winner, 2, effects);
        setState((s) => ({ ...s, roundWinner: winner, scores }));
        const champion = checkDuelWinner({ player1: scores[0], player2: scores[1] });
        if (champion)
          engine.timer = setTimeout(
            () => setState((s) => ({ ...s, phase: 'results', result: resultOf(champion, scores, s.names) })),
            ROUND_PAUSE_MS,
          );
      }
    });
    return () => clearTimeout(engine.timer);
  }, []);

  function answer(value: number): void {
    if (engine.answered || state.roundWinner !== null || engine.n < 0) return;
    if (value !== engine.correct) {
      playWrongSound();
      setState((s) => ({ ...s, wrong: new Set(s.wrong).add(value) }));
      return;
    }
    engine.answered = true;
    link.send({ t: 'answer', n: engine.n, value, reactionMs: performance.now() - engine.shownAt });
    setState((s) => ({ ...s, answered: true }));
  }

  return { state, answer };
}
