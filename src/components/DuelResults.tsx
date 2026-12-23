import { EndHero } from './EndHero';
import type { DuelResult } from '../game/duel';
import { Icon } from './Icon';

interface DuelResultsProps {
  result: DuelResult;
  onMenu: () => void;
  /** Absent chez l'invité d'un duel en réseau : c'est l'hôte qui relance. */
  onReplay?: () => void;
}

export function DuelResults({ result, onMenu, onReplay }: DuelResultsProps) {
  const winnerName = result.winner === 1 ? result.player1Name : result.player2Name;

  return (
    <section class="screen active duel-end">
      <div class="result-header">
        <h2><Icon name="sword" /> Duel terminé !</h2>
        <div class="final-score"><Icon name="trophy" /> {winnerName}</div>
        <div class="result-stats">
          <div class="result-stat">
            <div class="num">{result.scoreP1}</div>
            <div class="lbl">{result.player1Name}</div>
          </div>
          <div class="result-stat">
            <div class="num">{result.scoreP2}</div>
            <div class="lbl">{result.player2Name}</div>
          </div>
        </div>
      </div>

      <EndHero />

      <div class="result-actions">
        <button type="button" class="btn-secondary" onClick={onMenu}>
          <Icon name="house" /> Menu
        </button>
        {onReplay ? (
          <button type="button" class="btn-primary" onClick={onReplay}>
            <Icon name="arrow-clockwise" /> Revanche
          </button>
        ) : (
          <div class="net-waiting"><Icon name="hourglass" /> {result.player1Name} peut relancer une revanche…</div>
        )}
      </div>
    </section>
  );
}
