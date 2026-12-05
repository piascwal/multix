import { bestStage, loadCollection } from '../../game/multimon/collection';
import { MULTIMONS, type MultimonInfo } from '../../game/multimon/roster';
import { Icon } from '../Icon';
import { MultimonAvatar } from './MultimonAvatar';

interface MultimonSelectProps {
  selected: MultimonInfo;
  onChange: (multimon: MultimonInfo) => void;
}

/** Étape « Choisis ton multimon » : grille compacte, évolutions découvertes repliées. */
export function MultimonSelect({ selected, onChange }: MultimonSelectProps) {
  const collection = loadCollection();
  const discovered = Math.max(0, bestStage(collection, selected.id) + 1);

  return (
    <div class="mm-select" style={{ '--mm-color': selected.color, '--mm-accent': selected.accent }}>
      <div class="mm-grid" role="radiogroup">
        {MULTIMONS.map((m) => (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={m.id === selected.id}
            class={`mm-card${m.id === selected.id ? ' selected' : ''}`}
            style={{ '--mm-color': m.color, '--mm-accent': m.accent }}
            onClick={() => onChange(m)}
          >
            <MultimonAvatar multimon={m} stage={0} />
            <span class="mm-card-name">{m.name}</span>
            <span class="mm-type">
              <Icon name={m.icon} /> {m.typeLabel}
            </span>
          </button>
        ))}
      </div>

      <details class="mm-dex" key={selected.id}>
        <summary>
          <Icon name="sparkle" /> Évolutions découvertes
          <span class="mm-dex-count">
            {discovered} / {selected.stages.length}
          </span>
          <Icon name="caret-right" class="mm-dex-caret" />
        </summary>
        <div class="mm-dex-row">
          {selected.stages.map((name, i) => (
            <div key={name} class={`mm-dex-cell${i < discovered ? '' : ' locked'}`} title={i < discovered ? name : '???'}>
              <MultimonAvatar multimon={selected} stage={i} hidden={i >= discovered} />
              <span>{i < discovered ? name : '???'}</span>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}
