import { useEffect, useRef, useState } from 'preact/hooks';
import { playCorrectSound, playWrongSound } from '../game/audio';
import { DEFAULT_RULES, graceMs, netWinner, parseHostMessage, RoundReferee, type NetRules } from '../game/netDuel';
import { generateDistractors, QuestionSupplier } from '../game/questions';
import { shuffle } from '../game/random';
import type { HostRoom } from './hostRoom';
import type { NetLink } from './lobby';

/**
 * Déroulé d'une partie multi en réseau, vu d'un appareil. L'hôte est toujours
 * le joueur 0 et fait autorité ; les invités affichent ce qu'ils reçoivent.
 * Comme pour `DuelGame`, l'état mutable du moteur vit dans une ref, pour que
 * les messages réseau ne lisent jamais un état périmé.
 */

export interface NetQuestion {
  n: number;
  table: number;
  multiplier: number;
  options: number[];
}

export interface NetGameState {
  /** `room` : salon d'attente, avant le lancement par l'hôte. */
  phase: 'room' | 'playing' | 'results';
  names: string[];
  gone: boolean[];
  handicaps: number[];
  /** Notre place dans `names` (-1 tant que l'invité ne la connaît pas). */
  me: number;
  question: NetQuestion | null;
  wrong: ReadonlySet<number>;
  /** Bonne réponse donnée, en attente de l'arbitrage : les boutons sont figés. */
  answered: boolean;
  roundWinner: number | null;
  scores: number[];
  winner: number | null;
  rules: NetRules;
}

interface Effects {
  flashScreen: (color: 'green' | 'red') => void;
}

const ROUND_PAUSE_MS = 900;

const roomState = (names: string[], gone: boolean[], handicaps: number[], me: number): NetGameState => ({
  phase: 'room',
  names,
  gone,
  handicaps,
  me,
  question: null,
  wrong: new Set(),
  answered: false,
  roundWinner: null,
  scores: names.map(() => 0),
  winner: null,
  rules: DEFAULT_RULES,
});

/** Joue la fin de manche localement : son et flash si c'est nous qui marquons. */
function celebrate(winner: number, me: number, effects: Effects): void {
  if (winner !== me) return;
  playCorrectSound(1);
  effects.flashScreen('green');
}

export function useNetGameHost(room: HostRoom, tables: readonly number[], effects: Effects) {
  const [state, setState] = useState<NetGameState>(() => roomState(room.names, room.gone, room.handicaps, 0));
  const engine = useRef({
    supplier: new QuestionSupplier(tables),
    n: 0,
    correct: 0,
    shownAt: 0,
    scores: [] as number[],
    rules: DEFAULT_RULES,
    referee: null as RoundReferee | null,
    timer: undefined as ReturnType<typeof setTimeout> | undefined,
  }).current;

  function decide(winner: number): void {
    engine.scores = engine.scores.map((s, i) => (i === winner ? s + 1 : s));
    const scores = engine.scores;
    room.broadcast({ t: 'round', n: engine.n, winner, scores });
    celebrate(winner, 0, effects);
    setState((s) => ({ ...s, roundWinner: winner, scores }));
    const champion = netWinner(scores, engine.rules.target);
    engine.timer = setTimeout(() => {
      if (champion !== null) setState((s) => ({ ...s, phase: 'results', winner: champion }));
      else nextQuestion();
    }, ROUND_PAUSE_MS);
  }

  function nextQuestion(): void {
    engine.referee?.dispose();
    const { table, multiplier } = engine.supplier.next();
    engine.n++;
    engine.correct = table * multiplier;
    const options = shuffle([engine.correct, ...generateDistractors(table, multiplier, engine.correct)]);
    engine.referee = new RoundReferee(graceMs(room.maxLatencyMs), room.roundHandicaps, () => performance.now() - engine.shownAt, decide);
    engine.shownAt = performance.now();
    const question = { n: engine.n, table, multiplier, options };
    room.broadcast({ t: 'question', ...question });
    setState((s) => ({ ...s, question, wrong: new Set(), answered: false, roundWinner: null }));
  }

  function start(rules: NetRules = DEFAULT_RULES): void {
    clearTimeout(engine.timer);
    engine.rules = rules;
    room.start(rules);
    engine.scores = room.names.map(() => 0);
    setState({ ...roomState(room.names, room.gone, room.handicaps, 0), phase: 'playing', rules });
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
    referee.correct(0, performance.now() - engine.shownAt);
    setState((s) => ({ ...s, answered: true }));
  }

  useEffect(() => {
    room.onAnswer = (seat, g) => {
      if (g.n === engine.n && g.value === engine.correct) engine.referee?.correct(seat, g.reactionMs);
    };
    room.onChange = () => setState((s) => ({ ...s, names: room.names, gone: room.gone, handicaps: room.handicaps }));
    return () => {
      clearTimeout(engine.timer);
      engine.referee?.dispose();
    };
  }, []);

  return { state, answer, start };
}

export function useNetGameGuest(link: NetLink, effects: Effects) {
  const [state, setState] = useState<NetGameState>(() => roomState([link.peerName], [false], [0], -1));
  const engine = useRef({
    me: -1,
    n: -1,
    correct: 0,
    shownAt: 0,
    answered: false,
    target: DEFAULT_RULES.target,
    timer: undefined as ReturnType<typeof setTimeout> | undefined,
  }).current;

  useEffect(() => {
    link.listen((m) => {
      const msg = parseHostMessage(m);
      if (!msg) return;
      if (msg.t === 'players') {
        setState((s) => ({ ...s, names: msg.names, gone: msg.gone, handicaps: msg.handicaps }));
      } else if (msg.t === 'start') {
        clearTimeout(engine.timer);
        engine.me = msg.you;
        engine.n = -1;
        engine.target = msg.rules.target;
        setState((s) => ({ ...roomState(s.names, s.gone, s.handicaps, msg.you), phase: 'playing', rules: msg.rules }));
      } else if (msg.t === 'question') {
        clearTimeout(engine.timer);
        engine.n = msg.n;
        engine.correct = msg.table * msg.multiplier;
        engine.answered = false;
        engine.shownAt = performance.now();
        const { n, table, multiplier, options } = msg;
        setState((s) => ({
          ...s,
          question: { n, table, multiplier, options },
          wrong: new Set(),
          answered: false,
          roundWinner: null,
        }));
      } else if (msg.n === engine.n) {
        const { winner, scores } = msg;
        celebrate(winner, engine.me, effects);
        setState((s) => ({ ...s, roundWinner: winner, scores }));
        const champion = netWinner(scores, engine.target);
        if (champion !== null)
          engine.timer = setTimeout(
            () => setState((s) => ({ ...s, phase: 'results', winner: champion })),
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
