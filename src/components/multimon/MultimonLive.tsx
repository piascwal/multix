import { useEffect, useRef, useState } from 'preact/hooks';
import { playEvolveSound } from '../../game/audio';
import { pointsToNext, progressToNext, stageForScore } from '../../game/multimon/evolution';
import type { MultimonInfo } from '../../game/multimon/roster';
import { MultimonAvatar } from './MultimonAvatar';
import { useWideScreen } from './useWideScreen';

/** Durée de l'animation d'évolution en direct : le jeu, lui, ne s'arrête pas. */
const EVOLVE_MS = 1400;

/**
 * Le multimon à côté des questions, sur tablette : il évolue en direct, sans pause. Sur téléphone, rien
 * n'est montré (ni son) : les évolutions se découvrent à la fin de la partie.
 */
export function MultimonLive({ multimon, score }: { multimon: MultimonInfo; score: number }) {
  const wide = useWideScreen();
  const count = multimon.stages.length;
  const stage = stageForScore(score, count);
  const previous = useRef(stage);
  const [evolving, setEvolving] = useState(0);

  useEffect(() => {
    if (stage <= previous.current) return;
    previous.current = stage;
    if (!wide) return;
    playEvolveSound(stage);
    setEvolving((k) => k + 1);
    const timer = setTimeout(() => setEvolving(0), EVOLVE_MS);
    return () => clearTimeout(timer);
  }, [stage, wide]);

  if (!wide) return null;
  const left = pointsToNext(score, count);

  return (
    <aside class={`mm-live${evolving ? ' evolving' : ''}`} style={{ '--mm-color': multimon.color, '--mm-accent': multimon.accent }}>
      <div class="mm-live-stage">
        {evolving > 0 && <div key={evolving} class="mm-burst" />}
        <MultimonAvatar key={stage} multimon={multimon} stage={stage} class="mm-pop" />
      </div>
      {evolving > 0 && (
        <div key={`t${evolving}`} class="mm-live-banner">
          Évolution !
        </div>
      )}
      <div class="mm-live-name">{multimon.stages[stage]}</div>
      <div class="mm-live-level">
        Évo {stage + 1} / {count}
      </div>
      <div class="mm-bar">
        <div class="mm-bar-fill" style={{ width: `${progressToNext(score, count) * 100}%` }} />
      </div>
      <div class="mm-live-next">{left === null ? 'Forme ultime !' : `encore ${left} pts`}</div>
    </aside>
  );
}
