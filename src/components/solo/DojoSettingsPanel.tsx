import { GRACE_CHOICES, RATE_CHOICES, saveDecaySettings, type DecaySettings } from '../../game/multimon/dojo';
import { Icon } from '../Icon';

interface DojoSettingsPanelProps {
  settings: DecaySettings;
  onChange: (settings: DecaySettings) => void;
  onClose: () => void;
}

const rateLabel = (n: number) => (n === 0 ? 'Jamais' : n === 0.5 ? '½' : String(n));

/** Réglage de la régression du dojo (pour les parents) : délai sans perte, puis évolutions perdues par jour. */
export function DojoSettingsPanel({ settings, onChange, onClose }: DojoSettingsPanelProps) {
  function update(next: DecaySettings): void {
    saveDecaySettings(next);
    onChange(next);
  }

  return (
    <div class="sheet-backdrop" onClick={onClose}>
      <div class="sheet panel" role="dialog" aria-label="Réglages du dojo" onClick={(e) => e.stopPropagation()}>
        <div class="section-label">
          <Icon name="gear-six" /> Dojo : régression des multimon
        </div>

        <div class="sheet-label">Repos sans perte</div>
        <div class="chip-row" role="radiogroup">
          {GRACE_CHOICES.map((d) => (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={settings.graceDays === d}
              class={`chip${settings.graceDays === d ? ' active' : ''}`}
              onClick={() => update({ ...settings, graceDays: d })}
            >
              {d} j
            </button>
          ))}
        </div>

        <div class="sheet-label">Évolutions perdues par jour, ensuite</div>
        <div class="chip-row" role="radiogroup">
          {RATE_CHOICES.map((r) => (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={settings.stagesPerDay === r}
              class={`chip${settings.stagesPerDay === r ? ' active' : ''}`}
              onClick={() => update({ ...settings, stagesPerDay: r })}
            >
              {rateLabel(r)}
            </button>
          ))}
        </div>

        <p class="sheet-note">
          {settings.stagesPerDay === 0
            ? 'Les multimon ne régressent jamais.'
            : `Une forme ultime redevient bébé après ${Math.ceil(settings.graceDays + 11 / settings.stagesPerDay)} jours sans jouer avec elle.`}
        </p>

        <button type="button" class="btn-primary" style={{ width: '100%' }} onClick={onClose}>
          OK
        </button>
      </div>
    </div>
  );
}
