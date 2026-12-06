import { DUEL_MODES, LENGTH_CHOICES, lengthLabel, withMode, type DuelMode, type DuelSettings } from '../../game/arena/settings';
import { Icon, type IconName } from '../Icon';

const MODE_INFO: Record<DuelMode, { icon: IconName; label: string }> = {
  race: { icon: 'flag-checkered', label: 'Course' },
  timeattack: { icon: 'fire', label: 'Time Attack' },
  combat: { icon: 'sword', label: 'Combat' },
};

/** Phrase courte qui résume la règle du mode choisi. */
export function modeRule(settings: DuelSettings): string {
  if (settings.mode === 'race') return `Même question pour tous : le plus rapide marque. Premier à ${settings.length} points.`;
  if (settings.mode === 'timeattack') return 'Chacun ses questions et son compteur, qui fond de plus en plus vite. Le dernier en jeu gagne.';
  return "Même question pour tous : le plus rapide attaque, plus fort s'il est très rapide. Une erreur coûte un peu de vie. Dernier multimon debout gagne.";
}

interface DuelRulesPickerProps {
  settings: DuelSettings;
  onChange: (settings: DuelSettings) => void;
}

/** Choix du mode de duel et de sa longueur : deux rangées de boutons, sans défilement. */
export function DuelRulesPicker({ settings, onChange }: DuelRulesPickerProps) {
  return (
    <div class="rules-picker">
      <div class="seg-row" role="radiogroup" aria-label="Mode">
        {DUEL_MODES.map((mode) => (
          <button
            key={mode}
            type="button"
            role="radio"
            aria-checked={settings.mode === mode}
            class={`seg-btn seg-btn--tall${settings.mode === mode ? ' selected' : ''}`}
            onClick={() => onChange(withMode(settings, mode))}
          >
            <Icon name={MODE_INFO[mode].icon} />
            <span>{MODE_INFO[mode].label}</span>
          </button>
        ))}
      </div>
      <div class="seg-row" role="radiogroup" aria-label="Longueur">
        {LENGTH_CHOICES[settings.mode].map((length) => (
          <button
            key={length}
            type="button"
            role="radio"
            aria-checked={settings.length === length}
            class={`seg-btn${settings.length === length ? ' selected' : ''}`}
            onClick={() => onChange({ ...settings, length })}
          >
            {lengthLabel(settings.mode, length)}
          </button>
        ))}
      </div>
      <p class="rules-hint">{modeRule(settings)}</p>
    </div>
  );
}
