import { useState } from 'preact/hooks';
import { resetAdventure } from '../../game/adventure/progress';
import { resetDiscoveries } from '../../game/multimon/collection';
import { DAYS_TO_BABY_CHOICES, hoursPerStage, resetDojo, saveDecaySettings, type DecaySettings } from '../../game/multimon/dojo';
import { Icon } from '../Icon';

interface DojoSettingsPanelProps {
  settings: DecaySettings;
  onChange: (settings: DecaySettings) => void;
  /** Une progression vient d'être remise à zéro (l'écran derrière se met à jour). */
  onReset: () => void;
  onClose: () => void;
}

type Reset = 'adventure' | 'dojo';

/**
 * Réglages du solo, pour les parents : vitesse de régression du dojo, et remise à zéro de l'aventure ou du
 * dojo (par exemple après avoir testé, avant de laisser jouer l'enfant). Une remise à zéro se confirme par un
 * second appui.
 */
export function DojoSettingsPanel({ settings, onChange, onReset, onClose }: DojoSettingsPanelProps) {
  const [armed, setArmed] = useState<Reset | null>(null);
  const [done, setDone] = useState<Reset | null>(null);

  function update(next: DecaySettings): void {
    saveDecaySettings(next);
    onChange(next);
  }

  function reset(what: Reset): void {
    if (armed !== what) return setArmed(what);
    if (what === 'adventure') resetAdventure();
    else {
      resetDojo(Date.now());
      resetDiscoveries();
    }
    setArmed(null);
    setDone(what);
    onReset();
  }

  function resetButton(what: Reset, label: string) {
    return (
      <button type="button" class={`btn-secondary btn-icon-text reset-btn${armed === what ? ' armed' : ''}`} onClick={() => reset(what)}>
        <Icon name={done === what ? 'check' : 'arrow-clockwise'} />{' '}
        {armed === what ? 'Sûr ? Appuie encore' : done === what ? 'C’est fait' : label}
      </button>
    );
  }

  const days = settings.daysToBaby;
  return (
    <div class="sheet-backdrop" onClick={onClose}>
      <div class="sheet panel" role="dialog" aria-label="Réglages du solo" onClick={(e) => e.stopPropagation()}>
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
            : `Sans jouer avec lui, un multimon perd une évolution toutes les ${hoursPerStage(settings)} h : une forme ultime redevient bébé en ${days} jours.`}
        </p>

        <div class="section-label">
          <Icon name="arrow-clockwise" /> Repartir de zéro
        </div>
        <div class="reset-row">
          {resetButton('adventure', 'Aventure au niveau 1')}
          {resetButton('dojo', 'Dojo : tous en bébé')}
        </div>

        <button type="button" class="btn-primary" style={{ width: '100%' }} onClick={onClose}>
          OK
        </button>
      </div>
    </div>
  );
}
