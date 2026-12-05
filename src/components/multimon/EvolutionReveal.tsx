import { useState } from 'preact/hooks';
import { pointsToNext } from '../../game/multimon/evolution';
import type { MultimonInfo } from '../../game/multimon/roster';
import { Icon } from '../Icon';
import { MultimonAvatar } from './MultimonAvatar';
import { RevealOverlay } from './RevealOverlay';
import './reveal.css';

export interface EvolutionRevealProps {
  multimon: MultimonInfo;
  score: number;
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
export function EvolutionReveal({ multimon, score, reached, previousBest, onFinalForm }: EvolutionRevealProps) {
  const [playing, setPlaying] = useState(reached > 0);
  const left = pointsToNext(score, multimon.stages.length);
  const style = { '--mm-color': multimon.color, '--mm-accent': multimon.accent };

  return (
    <>
      {playing && (
        <RevealOverlay
          multimon={multimon}
          reached={reached}
          previousBest={previousBest}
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
          <small>{left === null ? 'Forme ultime atteinte, tu es une légende !' : `Prochaine évolution dans ${left} pts`}</small>
        </div>
        {reached > 0 && (
          <button type="button" class="mm-replay" onClick={() => setPlaying(true)} aria-label="Revoir les évolutions">
            <Icon name="arrow-clockwise" />
          </button>
        )}
      </div>
    </>
  );
}
