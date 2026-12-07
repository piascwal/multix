import { DAYS_TO_BABY_CHOICES, saveDecaySettings, type DecaySettings } from '../../game/multimon/dojo';
import { Icon } from '../Icon';

interface DojoSettingsPanelProps {
  settings: DecaySettings;
  onChange: (settings: DecaySettings) => void;
  onClose: () => void;
}

/** Réglage de la régression du dojo (pour les parents) : jours sans jouer pour redevenir bébé. */
export function DojoSettingsPanel({ settings, onChange, onClose }: DojoSettingsPanelProps) {
  function update(next: DecaySettings): void {
    saveDecaySettings(next);
    onChange(next);
  }

  const days = settings.daysToBaby;
  return (
    <div class="sheet-backdrop" onClick={onClose}>
      <div class="sheet panel" role="dialog" aria-label="Réglages du dojo" onClick={(e) => e.stopPropagation()}>
        <div class="section-label">
          <Icon name="gear-six" /> Dojo : régression des multimon
        </div>

        <div class="sheet-label">Redevient bébé sans jouer après</div>
        <div class="chip-row" role="radiogroup">
          {DAYS_TO_BABY_CHOICES.map((d) => (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={days === d}
              class={`chip${days === d ? ' active' : ''}`}
              onClick={() => update({ daysToBaby: d })}
            >
              {d === 0 ? 'Jamais' : `${d} j`}
            </button>
          ))}
        </div>

        <p class="sheet-note">
          {days === 0
            ? 'Les multimon ne régressent jamais.'
            : `Chaque jour sans jouer avec lui, un multimon perd 1/${days} de sa forme : bébé au bout de ${days} jours.`}
        </p>

        <button type="button" class="btn-primary" style={{ width: '100%' }} onClick={onClose}>
          OK
        </button>
      </div>
    </div>
  );
}
