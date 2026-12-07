import { useState } from 'preact/hooks';
import { pointsToNext } from '../../game/multimon/evolution';
import type { MultimonInfo } from '../../game/multimon/roster';
import { Icon } from '../Icon';
import { MultimonAvatar } from './MultimonAvatar';
import { RevealOverlay } from './RevealOverlay';
import './reveal.css';

export interface EvolutionRevealProps {
  multimon: MultimonInfo;
  /** Points d'évolution du multimon après la partie. */
  score: number;
  /** Évolution au début de la partie (dojo : il garde ses évolutions). */
  from?: number;
  /** Points d'évolution gagnés pendant la partie. */
  gained?: number;
  /** Évolution atteinte pendant la partie. */
  reached: number;
  /** Plus haute évolution découverte avant cette partie (-1 : jamais joué). */
  previousBest: number;
  onFinalForm?: () => void;
}

/**
 * Fin de partie. Si le multimon a évolué, le spectacle plein écran (RevealOverlay) rejoue ses évolutions une
 * à une ; ensuite, ce bloc résume la forme atteinte et ce qu'il reste pour la suivante.
 */
export function EvolutionReveal({ multimon, score, from = 0, gained, reached, previousBest, onFinalForm }: EvolutionRevealProps) {
  const [playing, setPlaying] = useState(reached > from);
  const left = pointsToNext(score, multimon.stages.length);
  const style = { '--mm-color': multimon.color, '--mm-accent': multimon.accent };

  return (
    <>
      {playing && (
        <RevealOverlay
          multimon={multimon}
          reached={reached}
          previousBest={previousBest}
          from={from}
          left={left}
          onFinalForm={onFinalForm}
          onClose={() => setPlaying(false)}
        />
      )}
      <div class="panel mm-summary" style={style}>
        <div class="mm-summary-avatar">
          <MultimonAvatar multimon={multimon} stage={reached} />
        </div>
        <div class="mm-summary-text">
          <b class="mm-summary-name">{multimon.stages[reached]}</b>
          <span>
            Évolution {reached + 1} / {multimon.stages.length}
            {reached > previousBest && reached > 0 && <span class="mm-new">NOUVEAU</span>}
          </span>
          <div class="mm-pips">
            {multimon.stages.map((name, i) => (
              <span key={name} class={`mm-pip${i <= reached ? ' on' : ''}${i > previousBest && i <= reached && i > 0 ? ' new' : ''}`} />
            ))}
          </div>
          {gained !== undefined && (
            <span class="mm-gain">
              +{gained} pts{reached > from ? ` · +${reached - from} évolution${reached - from > 1 ? 's' : ''}` : ''}
            </span>
          )}
          <small>{left === null ? 'Forme ultime atteinte, tu es une légende !' : `Prochaine évolution dans ${left} pts`}</small>
        </div>
        {reached > from && (
          <button type="button" class="mm-replay" onClick={() => setPlaying(true)} aria-label="Revoir les évolutions">
            <Icon name="arrow-clockwise" />
          </button>
        )}
      </div>
    </>
  );
}
