import { multimonById } from '../game/multimon/roster';
import { Trainer } from './adventure/WorldArt';
import { Icon } from './Icon';
import { MultimonAvatar } from './multimon/MultimonAvatar';
import { Scene } from './scene/Scene';

/** La troupe de l'accueil : multimon, évolution et place (en %) autour du dresseur, du fond vers l'avant. */
const CREW = [
  { id: 'givrou', stage: 2, x: 17, y: 47, size: 33 },
  { id: 'voltik', stage: 2, x: 83, y: 44, size: 34 },
  { id: 'nebulo', stage: 1, x: 81, y: 9, size: 30 },
  { id: 'plouffy', stage: 2, x: 17, y: 7, size: 34 },
  { id: 'germillon', stage: 0, x: 35, y: -5, size: 21 },
  { id: 'braizou', stage: 1, x: 64, y: -6, size: 27 },
] as const;

interface ModeSelectProps {
  onSelectNet: () => void;
  onSelectSolo: () => void;
  onSelectDuel: () => void;
  onViewLeaderboard: () => void;
}

/** Accueil : le multi en Wi-Fi d'abord (le mode le plus joué), puis le solo et le duel sur un seul téléphone. */
export function ModeSelect({ onSelectNet, onSelectSolo, onSelectDuel, onViewLeaderboard }: ModeSelectProps) {
  return (
    <section class="screen active home">
      <div class="full-scene">
        <Scene zone="prairie" height={760} horizon={0.5} />
      </div>
      <h1 class="logo">
        <span>MULTI</span>
        <i aria-hidden="true">×</i>
        <span>FUSION</span>
      </h1>
      <div class="home-crew" aria-hidden="true">
        <Trainer mood="joy" />
        {CREW.map((c) => (
          <span key={c.id} style={{ left: `${c.x}%`, bottom: `${c.y}%`, width: `${c.size}%` }}>
            <MultimonAvatar multimon={multimonById(c.id)!} stage={c.stage} />
          </span>
        ))}
      </div>

      <button type="button" class="mode-card mode-card--net" onClick={onSelectNet}>
        <Icon name="wifi-high" class="mode-card-icon" />
        <span class="mode-card-title">Multi en Wi-Fi</span>
        <span class="mode-card-desc">Chacun son appareil · 2 joueurs ou plus</span>
      </button>

      <button type="button" class="mode-card mode-card--solo" onClick={onSelectSolo}>
        <Icon name="game-controller" class="mode-card-icon" />
        <span class="mode-card-title">Solo</span>
      </button>

      <button type="button" class="mode-card mode-card--duel" onClick={onSelectDuel}>
        <Icon name="sword" class="mode-card-icon" />
        <span class="mode-card-title">Duel</span>
        <span class="mode-card-desc">À deux sur ce téléphone</span>
      </button>

      <button type="button" class="btn-secondary btn-icon-text home-board" onClick={onViewLeaderboard}>
        <Icon name="trophy" /> Classement
      </button>
    </section>
  );
}
