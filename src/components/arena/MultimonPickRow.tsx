import { dojoStatus, loadDecaySettings, loadDojo } from '../../game/multimon/dojo';
import { MULTIMONS, type MultimonInfo } from '../../game/multimon/roster';
import { Icon } from '../Icon';
import { MultimonAvatar } from '../multimon/MultimonAvatar';

/** Évolution avec laquelle un multimon entre en combat : celle qu'il a aujourd'hui au dojo. */
export function fightingStage(id: string): number {
  const now = Date.now();
  return dojoStatus(loadDojo(now), id, now, loadDecaySettings()).stage;
}

interface MultimonPickRowProps {
  label: string;
  selected: MultimonInfo;
  onChange: (multimon: MultimonInfo) => void;
}

/** Choix compact d'un multimon pour le combat : six avatars sur une ligne. */
export function MultimonPickRow({ label, selected, onChange }: MultimonPickRowProps) {
  const stage = fightingStage(selected.id);
  return (
    <div>
      <div class="mm-pick-label">
        {label} : {selected.stages[stage]} <Icon name={selected.icon} />
      </div>
      <div class="mm-pick-row" role="radiogroup" aria-label={label}>
        {MULTIMONS.map((m) => (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={m.id === selected.id}
            aria-label={m.name}
            class={`mm-pick${m.id === selected.id ? ' selected' : ''}`}
            style={{ '--mm-color': m.color }}
            onClick={() => onChange(m)}
          >
            <MultimonAvatar multimon={m} stage={fightingStage(m.id)} />
          </button>
        ))}
      </div>
    </div>
  );
}
