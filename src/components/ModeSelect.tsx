import { Icon } from './Icon';

interface ModeSelectProps {
  onSelectNet: () => void;
  onSelectSolo: () => void;
  onSelectDuel: () => void;
  onViewLeaderboard: () => void;
}

/** Accueil : le multi en Wi-Fi d'abord (le mode le plus joué), puis le solo et le duel sur un seul téléphone. */
export function ModeSelect({ onSelectNet, onSelectSolo, onSelectDuel, onViewLeaderboard }: ModeSelectProps) {
  return (
    <section class="screen active">
      <h1 class="neon-title">MULTI FUSION</h1>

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

      <button type="button" class="btn-secondary btn-icon-text" style={{ width: '100%', marginTop: '4px' }} onClick={onViewLeaderboard}>
        <Icon name="trophy" /> Classement
      </button>
    </section>
  );
}
