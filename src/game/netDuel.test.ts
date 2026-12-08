import { describe, expect, it, vi } from 'vitest';
import {
  graceMs,
  handicapLabel,
  isDefaultName,
  MAX_HANDICAP_MS,
  MAX_PLAYERS,
  netWinner,
  parseGuestMessage,
  parseHostMessage,
  RoundReferee,
  stepHandicap,
  uniqueName,
  validateAd,
  validateTables,
} from './netDuel';

describe('validateAd', () => {
  it('accepte une annonce propre et trie les tables', () => {
    expect(validateAd({ name: 'LEA', tables: [7, 3], players: 2 })).toEqual({ name: 'LEA', tables: [3, 7], players: 2 });
  });

  it('refuse un pseudo hors du jeu de caractères sûr ou un nombre de joueurs impossible', () => {
    expect(validateAd({ name: '<b>x</b>', tables: [3], players: 1 })).toBeNull();
    expect(validateAd({ name: 'UN PSEUDO TROP LONG', tables: [3], players: 1 })).toBeNull();
    expect(validateAd({ name: 'LEA', tables: [3], players: 0 })).toBeNull();
    expect(validateAd({ name: 'LEA', tables: [3], players: MAX_PLAYERS + 1 })).toBeNull();
  });

  it('refuse des tables vides, hors bornes, non entières ou en double', () => {
    expect(validateTables([])).toBeNull();
    expect(validateTables([1])).toBeNull();
    expect(validateTables([13])).toBeNull();
    expect(validateTables([2.5])).toBeNull();
    expect(validateTables([4, 4])).toBeNull();
    expect(validateTables('2,3')).toBeNull();
  });
});

describe('pseudos', () => {
  it('un pseudo vide ou « Joueur N » est un pseudo par défaut', () => {
    for (const n of ['', '  ', 'Joueur', 'JOUEUR', 'Joueur 2', 'joueur2']) expect(isDefaultName(n)).toBe(true);
    for (const n of ['Lea', 'Joueuse', 'Joueur Fou']) expect(isDefaultName(n)).toBe(false);
  });

  it('deux joueurs du même nom sont départagés par un numéro, sans dépasser 14 caractères', () => {
    expect(uniqueName('LEA', ['TOM'])).toBe('LEA');
    expect(uniqueName('LEA', ['LEA'])).toBe('LEA 2');
    expect(uniqueName('LEA', ['LEA', 'LEA 2'])).toBe('LEA 3');
    expect(uniqueName('MAXIMILIEN ABC', ['MAXIMILIEN ABC'])).toBe('MAXIMILIEN A 2');
  });
});

describe('parseHostMessage', () => {
  const question = { t: 'question', n: 3, table: 7, multiplier: 8, options: [56, 49, 63, 65] };

  it('accepte une question dont les options contiennent la bonne réponse', () => {
    expect(parseHostMessage(question)).toEqual(question);
  });

  it('refuse une question sans la bonne réponse ou aux options en double', () => {
    expect(parseHostMessage({ ...question, options: [49, 63, 65, 64] })).toBeNull();
    expect(parseHostMessage({ ...question, options: [56, 56, 63] })).toBeNull();
    expect(parseHostMessage({ ...question, multiplier: 11 })).toBeNull();
    // les tables de 11 et 12 ne sont plus jouées
    expect(parseHostMessage({ ...question, table: 11, options: [88, 77, 99, 66] })).toBeNull();
  });

  it('accepte la liste des joueurs, le début de partie et le résultat de manche à plusieurs', () => {
    const players = {
      t: 'players',
      names: ['LEA', 'TOM', 'ZOE'],
      gone: [false, false, true],
      handicaps: [2000, 0, 0],
      mons: [{ id: 'braizou', stage: 3 }, null, { id: 'plouffy', stage: 0 }],
      rules: { mode: 'combat', length: 100 },
    };
    expect(parseHostMessage(players)).toEqual(players);
    const start = { t: 'start', you: 2, rules: { mode: 'race', length: 10 }, tables: [3, 7] };
    expect(parseHostMessage(start)).toEqual(start);
    const round = { t: 'round', n: 1, winner: 2, scores: [0, 3, 1] };
    expect(parseHostMessage(round)).toEqual(round);
  });

  it('refuse un gagnant hors de la liste, un score impossible ou un message inconnu', () => {
    expect(parseHostMessage({ t: 'round', n: 1, winner: 3, scores: [0, 1, 0] })).toBeNull();
    expect(parseHostMessage({ t: 'round', n: 1, winner: 0, scores: [99_999, 1] })).toBeNull();
    const ok = { mons: [null], rules: { mode: 'race', length: 10 } };
    expect(parseHostMessage({ t: 'players', names: ['LEA', 'tom'], gone: [false, false], handicaps: [0, 0], ...ok })).toBeNull();
    expect(parseHostMessage({ t: 'players', names: ['LEA'], gone: [], handicaps: [0], ...ok })).toBeNull();
    expect(parseHostMessage({ t: 'players', names: ['LEA'], gone: [false], handicaps: [20_000], ...ok })).toBeNull();
    expect(parseHostMessage({ t: 'players', names: ['LEA'], gone: [false], handicaps: [0], ...ok, mons: [{ id: 'pikachu', stage: 0 }] })).toBeNull();
    expect(parseHostMessage({ t: 'players', names: ['LEA'], gone: [false], handicaps: [0], ...ok, rules: { mode: 'combat', length: 7 } })).toBeNull();
    expect(parseHostMessage({ t: 'start', you: 0, rules: { mode: 'race', length: 10 }, tables: [3] })).toBeNull();
    expect(parseHostMessage({ t: 'start', you: 1, rules: { mode: 'race', length: 10 }, tables: [] })).toBeNull();
    expect(parseHostMessage({ t: 'start', you: 1 })).toBeNull();
    expect(parseHostMessage({ t: 'start', you: 1, rules: { mode: 'race', length: 0 } })).toBeNull();
    expect(parseHostMessage({ t: 'ping', k: 1 })).toBeNull();
    expect(parseHostMessage(null)).toBeNull();
  });
});

describe('parseGuestMessage', () => {
  it('accepte une réponse et borne le temps de réaction', () => {
    expect(parseGuestMessage({ t: 'answer', n: 2, value: 12, reactionMs: -5 })).toEqual({
      t: 'answer',
      n: 2,
      value: 12,
      reactionMs: 0,
    });
    expect(parseGuestMessage({ t: 'answer', n: 2, value: 12, reactionMs: 1e9 })).toMatchObject({ reactionMs: 120_000 });
  });

  it('refuse une réponse mal formée', () => {
    expect(parseGuestMessage({ t: 'answer', n: 2, value: '12', reactionMs: 300 })).toBeNull();
    expect(parseGuestMessage({ t: 'answer', n: 2, value: 12, reactionMs: Number.NaN })).toBeNull();
  });
});

describe('netWinner et graceMs', () => {
  it('le premier au score cible gagne', () => {
    expect(netWinner([3, 9, 2], 10)).toBeNull();
    expect(netWinner([3, 10, 2], 10)).toBe(1);
  });

  it('attend un aller-retour plus une marge, borné', () => {
    expect(graceMs(40)).toBe(120);
    expect(graceMs(null)).toBe(280);
    expect(graceMs(5000)).toBe(600);
  });
});

describe('handicaps', () => {
  it('avance et recule par crans, de 0 à 10 s', () => {
    expect(stepHandicap(0, 1)).toBe(200);
    expect(stepHandicap(200, 1)).toBe(500);
    expect(stepHandicap(0, -1)).toBe(0);
    expect(stepHandicap(MAX_HANDICAP_MS, 1)).toBe(MAX_HANDICAP_MS);
    expect(stepHandicap(1000, -1)).toBe(500);
  });

  it("s'affiche en secondes à la française", () => {
    expect(handicapLabel(500)).toBe('0,5 s');
    expect(handicapLabel(2000)).toBe('2 s');
  });
});

describe('RoundReferee', () => {
  /** Horloge simulée : `elapsed` suit les minuteurs factices de vitest. */
  function setup(handicaps: number[] = [0, 0, 0], grace = 200) {
    vi.useFakeTimers();
    const start = Date.now();
    const onDecide = vi.fn();
    const referee = new RoundReferee(grace, handicaps, () => Date.now() - start, onDecide);
    return { referee, onDecide };
  }

  it('sans handicap, attend le délai de grâce après la première bonne réponse', () => {
    const { referee, onDecide } = setup();
    vi.advanceTimersByTime(800);
    referee.correct(0, 800);
    vi.advanceTimersByTime(199);
    expect(onDecide).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onDecide).toHaveBeenCalledWith(0);
  });

  it('le plus rapide gagne même si sa réponse arrive après les autres', () => {
    const { referee, onDecide } = setup();
    vi.advanceTimersByTime(800);
    referee.correct(0, 800);
    referee.correct(2, 950);
    referee.correct(1, 700);
    vi.runAllTimers();
    expect(onDecide).toHaveBeenCalledTimes(1);
    expect(onDecide).toHaveBeenCalledWith(1);
  });

  it('à égalité, le premier arrivé garde le point', () => {
    const { referee, onDecide } = setup();
    referee.correct(2, 500);
    referee.correct(0, 500);
    vi.runAllTimers();
    expect(onDecide).toHaveBeenCalledWith(2);
  });

  it("le handicap s'ajoute au temps de réaction : l'enfant plus lent gagne contre l'adulte handicapé", () => {
    // l'adulte (0) a 2 s de handicap, l'enfant (1) aucun
    const { referee, onDecide } = setup([2000, 0]);
    vi.advanceTimersByTime(600);
    referee.correct(0, 600); // total 2 600 ms
    vi.advanceTimersByTime(1500);
    expect(onDecide).not.toHaveBeenCalled(); // l'enfant peut encore répondre avant 2,6 s
    referee.correct(1, 2100); // total 2 100 ms
    vi.runAllTimers();
    expect(onDecide).toHaveBeenCalledWith(1);
  });

  it("l'adulte handicapé gagne quand même si personne ne répond à temps", () => {
    const { referee, onDecide } = setup([2000, 0]);
    vi.advanceTimersByTime(600);
    referee.correct(0, 600);
    vi.advanceTimersByTime(2000 + 200 - 1);
    expect(onDecide).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onDecide).toHaveBeenCalledWith(0);
  });

  it("l'enfant sans handicap n'attend pas les adultes handicapés plus que nécessaire", () => {
    // l'enfant (0) répond en 1 s ; les adultes ont 2 s : aucun ne peut faire mieux, on attend juste la grâce
    const { referee, onDecide } = setup([0, 2000, 2000]);
    vi.advanceTimersByTime(1000);
    referee.correct(0, 1000);
    vi.advanceTimersByTime(0);
    expect(onDecide).toHaveBeenCalledWith(0);
  });

  it('décide aussitôt quand plus personne ne peut répondre', () => {
    const { referee, onDecide } = setup([0, Infinity]);
    referee.correct(0, 900);
    expect(onDecide).toHaveBeenCalledWith(0);
  });

  it('ignore les réponses après la décision, et dispose annule la décision en attente', () => {
    const { referee, onDecide } = setup();
    referee.correct(1, 500);
    vi.runAllTimers();
    referee.correct(0, 10);
    vi.runAllTimers();
    expect(onDecide).toHaveBeenCalledTimes(1);

    const other = new RoundReferee(200, [0, 0], () => 0, onDecide);
    other.correct(0, 800);
    other.dispose();
    vi.runAllTimers();
    expect(onDecide).toHaveBeenCalledTimes(1);
  });
});
