import { EndHero } from '../EndHero';
import './arena.css';
import { Icon } from '../Icon';
import type { ArenaResult } from './arenaResult';

interface ArenaResultsProps {
  result: ArenaResult;
  onMenu: () => void;
  /** Absent chez un invité en réseau : c'est l'hôte qui relance. */
  onReplay?: () => void;
  hostName?: string;
}

/** Fin d'un duel Time Attack ou Combat : le vainqueur, puis le classement complet. */
export function ArenaResults({ result, onMenu, onReplay, hostName }: ArenaResultsProps) {
  const winner = result.ranking[0];
  return (
    <section class="screen active duel-end">
      <div class="result-header">
        <h2>
          <Icon name={result.mode === 'combat' ? 'sword' : 'fire'} /> {result.mode === 'combat' ? 'Combat terminé !' : 'Time Attack terminé !'}
        </h2>
        {winner && (
          <div class="final-score">
            <Icon name="trophy" /> {winner.name}
          </div>
        )}
        <div class="arena-ranking">
          {result.ranking.map((r, i) => (
            <div key={`${i}-${r.name}`} class="arena-rank">
              <span class="arena-rank-pos">{i + 1}</span>
              <span class="arena-rank-name">{r.name}</span>
              <span class="arena-rank-detail">{r.detail}</span>
            </div>
          ))}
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
          <div class="net-waiting">
            <Icon name="hourglass" /> {hostName ?? "L'hôte"} peut relancer une revanche…
          </div>
        )}
      </div>
    </section>
  );
}
