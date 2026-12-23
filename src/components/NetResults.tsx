import { EndHero } from './EndHero';
import type { NetGameState } from '../net/useNetDuel';
import { Icon } from './Icon';

interface NetResultsProps {
  state: NetGameState;
  onMenu: () => void;
  /** Chez l'hôte seulement : c'est lui qui relance. */
  onReplay?: () => void;
}

/** Fin de partie multi : le classement de tous les joueurs. */
export function NetResults({ state, onMenu, onReplay }: NetResultsProps) {
  const { names, scores, gone, me, winner } = state;
  const ranking = names
    .map((name, i) => ({ name, i, score: scores[i] ?? 0 }))
    .sort((a, b) => (a.i === winner ? -1 : b.i === winner ? 1 : b.score - a.score));

  return (
    <section class="screen active duel-end">
      <div class="result-header">
        <h2>
          <Icon name="flag-checkered" /> Partie terminée !
        </h2>
        <div class="final-score">
          <Icon name="trophy" /> {winner !== null ? names[winner] : ''}
        </div>
      </div>

      <ol class="panel net-ranking">
        {ranking.map((p, rank) => (
          <li key={p.i} class={`${p.i === me ? 'net-ranking-me' : ''}${gone[p.i] ? ' net-score--gone' : ''}`}>
            <span class="net-ranking-rank">{rank + 1}</span>
            <span class="net-ranking-name">{p.name}</span>
            <span class="net-ranking-score">{p.score}</span>
          </li>
        ))}
      </ol>

      <EndHero lost={winner !== null && winner !== me} />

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
            <Icon name="hourglass" /> {names[0]} peut relancer…
          </div>
        )}
      </div>
    </section>
  );
}
