import { useState } from 'preact/hooks';
import { LEVELS, ZONES, currentLevel, totalStars, zoneCleared } from '../../game/adventure/levels';
import { badgeImage } from '../../game/adventure/worldImages';
import { ZoneBadge } from '../adventure/WorldArt';
import { loadAdventure } from '../../game/adventure/progress';
import { dojoStatus, loadDecaySettings, loadDojo, type DecaySettings } from '../../game/multimon/dojo';
import { MULTIMONS } from '../../game/multimon/roster';
import { Icon } from '../Icon';
import { MultimonAvatar } from '../multimon/MultimonAvatar';
import { DojoSettingsPanel } from './DojoSettingsPanel';
import './solo.css';

interface SoloHubProps {
  onAdventure: () => void;
  onDojo: () => void;
  onBack: () => void;
}

/** Choix du solo : l'Aventure (carte de niveaux) ou le Dojo (ses multimon, qui gardent leurs évolutions). */
export function SoloHub({ onAdventure, onDojo, onBack }: SoloHubProps) {
  const [settings, setSettings] = useState<DecaySettings>(loadDecaySettings);
  const [editing, setEditing] = useState(false);
  // relit l'aventure et le dojo après une remise à zéro dans les réglages
  const [, setRevision] = useState(0);
  const now = Date.now();
  const dojo = loadDojo(now);
  const { stars } = loadAdventure();
  const level = currentLevel(stars);
  const done = level >= LEVELS.length;
  const zone = ZONES[LEVELS[Math.min(level, LEVELS.length - 1)]!.zone]!;

  return (
    <section class="screen active solo-hub">
      <h1 class="neon-title solo-hub-title">SOLO</h1>

      <button type="button" class="mode-card hub-card hub-adventure" onClick={onAdventure}>
        <span class="hub-adventure-bg" aria-hidden="true" />
        <Icon name="map-trifold" class="mode-card-icon" />
        <span class="mode-card-title">Aventure</span>
        <span class="hub-sub">{done ? 'Aventure terminée !' : level === 0 ? 'Pars à la rencontre des multimon' : `Niveau ${level + 1} · ${zone.name}`}</span>
        <span class="hub-stars">
          <Icon name="star" /> {totalStars(stars)} / {LEVELS.length * 3}
        </span>
        {badgeImage(0) && (
          <span class="hub-badges" aria-label={`${ZONES.filter((_, z) => zoneCleared(stars, z)).length} badges sur ${ZONES.length}`}>
            {ZONES.map((zone, z) => (
              <ZoneBadge key={zone.id} zone={z} won={zoneCleared(stars, z)} />
            ))}
          </span>
        )}
      </button>

      <button type="button" class="mode-card hub-card hub-dojo" onClick={onDojo}>
        <Icon name="barbell" class="mode-card-icon" />
        <span class="mode-card-title">Dojo</span>
        <span class="hub-team">
          {MULTIMONS.map((m) => {
            const status = dojoStatus(dojo, m.id, now, settings);
            return (
              <span key={m.id} class={`hub-mm mood-${status.mood}`} style={{ '--mm-color': m.color }}>
                <MultimonAvatar multimon={m} stage={status.stage} />
              </span>
            );
          })}
        </span>
      </button>

      <div class="hub-actions">
        <button type="button" class="btn-secondary btn-icon-text" onClick={onBack}>
          <Icon name="caret-left" /> Menu
        </button>
        <button type="button" class="btn-secondary btn-icon-text" onClick={() => setEditing(true)} aria-label="Réglages du solo">
          <Icon name="gear-six" /> Réglages
        </button>
      </div>

      {editing && (
        <DojoSettingsPanel
          settings={settings}
          onChange={setSettings}
          onReset={() => setRevision((r) => r + 1)}
          onClose={() => setEditing(false)}
        />
      )}
    </section>
  );
}
