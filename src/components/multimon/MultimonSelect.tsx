import { bestStage, loadCollection } from '../../game/multimon/collection';
import { moodLabel, type DojoStatus } from '../../game/multimon/dojo';
import { MULTIMONS, type MultimonInfo } from '../../game/multimon/roster';
import { Icon } from '../Icon';
import { MultimonAvatar } from './MultimonAvatar';
import '../solo/solo.css';

interface MultimonSelectProps {
  selected: MultimonInfo;
  onChange: (multimon: MultimonInfo) => void;
  /** Dojo : évolution actuelle et forme de chaque multimon. */
  dojo?: Record<string, DojoStatus>;
}

/** Étape « Choisis ton multimon » : grille compacte, évolutions découvertes repliées. */
export function MultimonSelect({ selected, onChange, dojo }: MultimonSelectProps) {
  const collection = loadCollection();
  const discovered = Math.max(0, bestStage(collection, selected.id) + 1, (dojo?.[selected.id]?.stage ?? -1) + 1);

  return (
    <div class="mm-select" style={{ '--mm-color': selected.color, '--mm-accent': selected.accent }}>
      <div class="mm-grid" role="radiogroup">
        {MULTIMONS.map((m) => {
          const status = dojo?.[m.id];
          return (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={m.id === selected.id}
            class={`mm-card${m.id === selected.id ? ' selected' : ''}${status ? ` mood-${status.mood}` : ''}`}
            style={{ '--mm-color': m.color, '--mm-accent': m.accent }}
            onClick={() => onChange(m)}
          >
            <MultimonAvatar multimon={m} stage={status?.stage ?? 0} />
            <span class="mm-card-name">{status ? m.stages[status.stage] : m.name}</span>
            {status ? (
              <>
                <span class="mm-energy" aria-hidden="true">
                  <span style={{ width: `${status.energy * 100}%` }} />
                </span>
                <span class="mm-mood">{moodLabel(status)}</span>
              </>
            ) : (
              <span class="mm-type">
                <Icon name={m.icon} /> {m.typeLabel}
              </span>
            )}
          </button>
          );
        })}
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
