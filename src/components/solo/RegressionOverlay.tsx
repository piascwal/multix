import { createPortal } from 'preact/compat';
import { useEffect, useState } from 'preact/hooks';
import type { MultimonInfo } from '../../game/multimon/roster';
import { MultimonAvatar } from '../multimon/MultimonAvatar';
import './solo.css';

export interface Regression {
  multimon: MultimonInfo;
  from: number;
  to: number;
}

interface RegressionOverlayProps {
  regressions: readonly Regression[];
  /** Le joueur choisit d'entraîner ce multimon (ou ferme sans choisir). */
  onDone: (train: MultimonInfo | null) => void;
}

/** Temps entre deux formes quand le multimon rapetisse. */
const STEP_MS = 650;

/**
 * À l'arrivée au dojo, les multimon laissés au repos trop longtemps ont régressé : on le montre, l'un après
 * l'autre. La créature perd ses formes une à une (elle pâlit, tremble et rapetisse), puis le joueur peut
 * choisir de l'entraîner tout de suite.
 */
export function RegressionOverlay({ regressions, onDone }: RegressionOverlayProps) {
  const [index, setIndex] = useState(0);
  const current = regressions[index]!;
  const [stage, setStage] = useState(current.from);

  useEffect(() => setStage(current.from), [index]);
  useEffect(() => {
    if (stage <= current.to) return;
    const timer = setTimeout(() => setStage((s) => s - 1), stage === current.from ? 1100 : STEP_MS);
    return () => clearTimeout(timer);
  }, [stage, index]);

  const m = current.multimon;
  const finished = stage <= current.to;
  const lost = current.from - current.to;

  function next(): void {
    if (index + 1 < regressions.length) setIndex(index + 1);
    else onDone(null);
  }

  return createPortal(
    <div class="regress-ov" style={{ '--mm-color': m.color, '--mm-accent': m.accent }} role="dialog" aria-label="Un multimon a régressé">
      <div class="regress-bg" />
      <div class="regress-title">{finished ? `${m.stages[current.to]} s’est ennuyé…` : `${m.stages[current.from]} t’attendait…`}</div>
      <div class="regress-stage">
        <div key={stage} class={`regress-avatar${stage < current.from ? ' shrink' : ''}`}>
          <MultimonAvatar multimon={m} stage={stage} />
        </div>
        {!finished && <div class="regress-drip" />}
      </div>
      <div class={`regress-name${finished ? ' done' : ''}`}>
        {m.stages[stage]}
        {finished && <span class="regress-lost">-{lost}</span>}
      </div>
      <div class="mm-pips">
        {m.stages.map((name, i) => (
          <span key={name} class={`mm-pip${i <= stage ? ' on' : ''}${i > stage && i <= current.from ? ' lost' : ''}`} />
        ))}
      </div>
      {finished && (
        <div class="regress-actions">
          <button type="button" class="btn-start" onClick={() => onDone(m)}>
            Je l’entraîne !
          </button>
          <button type="button" class="btn-secondary" onClick={next}>
            {index + 1 < regressions.length ? 'Suivant' : 'Plus tard'}
          </button>
        </div>
      )}
    </div>,
    document.body,
  );
}
