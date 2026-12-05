import { describe, expect, it, vi } from 'vitest';
import {
  graceMs,
  parseGuestMessage,
  parseHostMessage,
  RoundReferee,
  validateAd,
  validateTables,
} from './netDuel';

describe('validateAd', () => {
  it('accepte une annonce propre et trie les tables', () => {
    expect(validateAd({ name: 'LEA', tables: [7, 3] })).toEqual({ name: 'LEA', tables: [3, 7] });
  });

  it('refuse un pseudo hors du jeu de caractères sûr', () => {
    expect(validateAd({ name: '<b>x</b>', tables: [3] })).toBeNull();
    expect(validateAd({ name: 'UN PSEUDO TROP LONG', tables: [3] })).toBeNull();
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

describe('parseHostMessage', () => {
  const question = { t: 'question', n: 3, table: 7, multiplier: 8, options: [56, 49, 63, 65] };

  it('accepte une question dont les options contiennent la bonne réponse', () => {
    expect(parseHostMessage(question)).toEqual(question);
  });

  it('refuse une question sans la bonne réponse ou aux options en double', () => {
    expect(parseHostMessage({ ...question, options: [49, 63, 65, 64] })).toBeNull();
    expect(parseHostMessage({ ...question, options: [56, 56, 63] })).toBeNull();
    expect(parseHostMessage({ ...question, multiplier: 11 })).toBeNull();
  });

  it('accepte le début de partie et le résultat de manche', () => {
    expect(parseHostMessage({ t: 'start', names: ['LEA', 'TOM'] })).toEqual({ t: 'start', names: ['LEA', 'TOM'] });
    expect(parseHostMessage({ t: 'round', n: 1, winner: 2, scores: [0, 1] })).toEqual({
      t: 'round',
      n: 1,
      winner: 2,
      scores: [0, 1],
    });
  });

  it('refuse un score impossible ou un message inconnu', () => {
    expect(parseHostMessage({ t: 'round', n: 1, winner: 3, scores: [0, 1] })).toBeNull();
    expect(parseHostMessage({ t: 'round', n: 1, winner: 1, scores: [99, 1] })).toBeNull();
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
    expect(parseGuestMessage({ t: 'answer', n: 2, value: 12, reactionMs: 1e9 })?.reactionMs).toBe(120_000);
  });

  it('refuse une réponse mal formée', () => {
    expect(parseGuestMessage({ t: 'answer', n: 2, value: '12', reactionMs: 300 })).toBeNull();
    expect(parseGuestMessage({ t: 'answer', n: 2, value: 12, reactionMs: Number.NaN })).toBeNull();
  });
});

describe('graceMs', () => {
  it('attend un aller-retour plus une marge, borné', () => {
    expect(graceMs(40)).toBe(120);
    expect(graceMs(null)).toBe(280);
    expect(graceMs(5000)).toBe(600);
  });
});

describe('RoundReferee', () => {
  function setup() {
    vi.useFakeTimers();
    const onDecide = vi.fn();
    const referee = new RoundReferee(200, onDecide);
    return { referee, onDecide };
  }

  it("l'invité gagne s'il répond juste avant l'hôte", () => {
    const { referee, onDecide } = setup();
    referee.guestCorrect(900);
    expect(onDecide).toHaveBeenCalledWith(2);
    referee.hostCorrect(1200);
    vi.runAllTimers();
    expect(onDecide).toHaveBeenCalledTimes(1);
  });

  it("l'hôte gagne après le délai de grâce si l'invité ne répond pas", () => {
    const { referee, onDecide } = setup();
    referee.hostCorrect(800);
    vi.advanceTimersByTime(199);
    expect(onDecide).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onDecide).toHaveBeenCalledWith(1);
  });

  it("l'invité plus rapide l'emporte même si sa réponse arrive après celle de l'hôte", () => {
    const { referee, onDecide } = setup();
    referee.hostCorrect(800);
    referee.guestCorrect(750);
    expect(onDecide).toHaveBeenCalledWith(2);
    vi.runAllTimers();
    expect(onDecide).toHaveBeenCalledTimes(1);
  });

  it("une réponse de l'invité plus lente ne vole pas la manche", () => {
    const { referee, onDecide } = setup();
    referee.hostCorrect(800);
    referee.guestCorrect(950);
    vi.runAllTimers();
    expect(onDecide).toHaveBeenCalledTimes(1);
    expect(onDecide).toHaveBeenCalledWith(1);
  });

  it('dispose annule la décision en attente', () => {
    const { referee, onDecide } = setup();
    referee.hostCorrect(800);
    referee.dispose();
    vi.runAllTimers();
    expect(onDecide).not.toHaveBeenCalled();
  });
});
