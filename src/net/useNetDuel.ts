import { useEffect, useRef, useState } from 'preact/hooks';
import { playCorrectSound, playWrongSound } from '../game/audio';
import { DEFAULT_RULES, graceMs, netWinner, parseHostMessage, RoundReferee, type NetRules } from '../game/netDuel';
import { generateDistractors, QuestionSupplier } from '../game/questions';
import { shuffle } from '../game/random';
import type { MonPick } from '../game/arena/netArena';
import type { ArenaView } from '../game/arena/view';
import type { HostRoom } from './hostRoom';
import type { NetLink } from './lobby';
import { useArenaGuest, useArenaHost } from './useNetArena';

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
  /** Multimon de chaque joueur, pour le combat. */
  mons: (MonPick | null)[];
  /** Tables de la partie (chacun tire ses propres questions en Time Attack et en combat). */
  tables: number[];
  /** Jauges du Time Attack ou du combat (null en course). */
  arena: ArenaView | null;
}

interface Effects {
  flashScreen: (color: 'green' | 'red') => void;
}

const ROUND_PAUSE_MS = 900;

const roomState = (names: string[], gone: boolean[], handicaps: number[], me: number, mons: (MonPick | null)[] = [], rules: NetRules = DEFAULT_RULES): NetGameState => ({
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
  rules,
  mons,
  tables: [],
  arena: null,
});

/** Joue la fin de manche localement : son et flash si c'est nous qui marquons. */
function celebrate(winner: number, me: number, effects: Effects): void {
  if (winner !== me) return;
  playCorrectSound(1);
  effects.flashScreen('green');
}

export function useNetGameHost(room: HostRoom, tables: readonly number[], effects: Effects) {
  const [state, setState] = useState<NetGameState>(() => roomState(room.names, room.gone, room.handicaps, 0, room.mons, room.rules));
  const arena = useArenaHost(room, () => setTimeout(() => setState((s) => ({ ...s, phase: 'results' })), ROUND_PAUSE_MS));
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
    if (engine.rules.mode === 'combat') {
      // le plus rapide attaque ; si c'était le dernier coup, l'arène annonce la fin
      if (arena.hit(winner, engine.referee?.bestReactionMs ?? 0)) return;
      engine.timer = setTimeout(nextQuestion, ROUND_PAUSE_MS);
      return;
    }
    const champion = netWinner(scores, engine.rules.length);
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
    // en combat, un multimon K.O. ne répondra plus : il ne doit faire attendre personne
    const handicaps = room.roundHandicaps.map((h, i) => (arena.inPlay(i) || engine.rules.mode !== 'combat' ? h : Infinity));
    engine.referee = new RoundReferee(graceMs(room.maxLatencyMs), handicaps, () => performance.now() - engine.shownAt, decide);
    engine.shownAt = performance.now();
    const question = { n: engine.n, table, multiplier, options };
    room.broadcast({ t: 'question', ...question });
    setState((s) => ({ ...s, question, wrong: new Set(), answered: false, roundWinner: null }));
  }

  function start(rules: NetRules = room.rules): void {
    clearTimeout(engine.timer);
    engine.referee?.dispose();
    engine.referee = null;
    arena.stop();
    engine.rules = rules;
    room.start(rules);
    engine.scores = room.names.map(() => 0);
    setState({ ...roomState(room.names, room.gone, room.handicaps, 0, room.mons, rules), phase: 'playing', tables: [...tables] });
    if (rules.mode !== 'race') arena.start(rules);
    if (rules.mode !== 'timeattack') nextQuestion();
  }

  function answer(value: number): void {
    const referee = engine.referee;
    if (!referee || referee.isDecided) return;
    if (engine.rules.mode === 'combat' && !arena.inPlay(0)) return;
    if (performance.now() - engine.shownAt < (room.handicaps[0] ?? 0)) return; // encore bloqué par le handicap
    if (value !== engine.correct) {
      playWrongSound();
      setState((s) => ({ ...s, wrong: new Set(s.wrong).add(value) }));
      if (engine.rules.mode === 'combat') arena.answer(false, 0);
      return;
    }
    // le handicap bloque les réponses au début de la question : on compte le temps à partir du déblocage
    const reaction = performance.now() - engine.shownAt - (room.handicaps[0] ?? 0);
    if (reaction < 0) return;
    referee.correct(0, reaction);
    setState((s) => ({ ...s, answered: true }));
  }

  useEffect(() => {
    room.onAnswer = (seat, g) => {
      if (g.n === engine.n && g.value === engine.correct) engine.referee?.correct(seat, g.reactionMs);
    };
    room.onChange = () => {
      room.gone.forEach((g, i) => g && arena.leave(i));
      setState((s) => ({ ...s, names: room.names, gone: room.gone, handicaps: room.handicaps, mons: room.mons, rules: room.rules }));
    };
    return () => {
      clearTimeout(engine.timer);
      engine.referee?.dispose();
      arena.stop();
    };
  }, []);


  return { state: { ...state, arena: arena.view }, answer, start, arenaAnswer: arena.answer };
}

export function useNetGameGuest(link: NetLink, effects: Effects) {
  const [state, setState] = useState<NetGameState>(() => roomState([link.peerName], [false], [0], -1));
  const arena = useArenaGuest(link);
  const engine = useRef({
    me: -1,
    n: -1,
    correct: 0,
    shownAt: 0,
    answered: false,
    target: DEFAULT_RULES.length,
    combat: false,
    mons: [] as (MonPick | null)[],
    timer: undefined as ReturnType<typeof setTimeout> | undefined,
  }).current;

  useEffect(() => {
    link.listen((m) => {
      const msg = parseHostMessage(m);
      if (!msg) return;
      if (msg.t === 'players') {
        engine.mons = msg.mons;
        setState((s) => ({ ...s, names: msg.names, gone: msg.gone, handicaps: msg.handicaps, mons: msg.mons, rules: s.phase === 'room' ? msg.rules : s.rules }));
      } else if (msg.t === 'start') {
        clearTimeout(engine.timer);
        engine.me = msg.you;
        engine.n = -1;
        engine.target = msg.rules.length;
        engine.combat = msg.rules.mode === 'combat';
        arena.begin(msg.rules, engine.mons, msg.you);
        setState((s) => ({ ...roomState(s.names, s.gone, s.handicaps, msg.you, s.mons, msg.rules), phase: 'playing', tables: msg.tables }));
      } else if (msg.t === 'fight' || msg.t === 'clocks') {
        arena.apply(msg);
      } else if (msg.t === 'over') {
        engine.timer = setTimeout(() => setState((s) => ({ ...s, phase: 'results' })), ROUND_PAUSE_MS);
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
        // en combat, la fin vient du K.O. (message `over`), pas d'un score
        const champion = engine.combat ? null : netWinner(scores, engine.target);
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
    if (performance.now() - engine.shownAt < (state.handicaps[engine.me] ?? 0)) return; // encore bloqué par le handicap
    if (engine.combat && !arena.inPlay()) return;
    if (value !== engine.correct) {
      playWrongSound();
      setState((s) => ({ ...s, wrong: new Set(s.wrong).add(value) }));
      if (engine.combat) arena.answer(false, 0);
      return;
    }
    engine.answered = true;
    // temps compté à partir du déblocage (fin du handicap), l'hôte ajoute le handicap
    const reactionMs = Math.max(0, performance.now() - engine.shownAt - (state.handicaps[engine.me] ?? 0));
    link.send({ t: 'answer', n: engine.n, value, reactionMs });
    setState((s) => ({ ...s, answered: true }));
  }

  return { state: { ...state, arena: arena.view }, answer, arenaAnswer: arena.answer };
}
