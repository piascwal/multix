import { Icon } from './Icon';

interface ModeSelectProps {
  onSelectSolo: () => void;
  onSelectDuel: () => void;
  onViewLeaderboard: () => void;
}

export function ModeSelect({ onSelectSolo, onSelectDuel, onViewLeaderboard }: ModeSelectProps) {
  return (
    <section class="screen active">
      <h1 class="neon-title">MULTI FUSION</h1>

      <button type="button" class="mode-card mode-card--solo" onClick={onSelectSolo}>
        <Icon name="game-controller" class="mode-card-icon" />
        <span class="mode-card-title">Solo</span>
      </button>

      <button type="button" class="mode-card mode-card--duel" onClick={onSelectDuel}>
        <Icon name="sword" class="mode-card-icon" />
        <span class="mode-card-title">Duel</span>
      </button>

      <button type="button" class="btn-secondary btn-icon-text" style={{ width: '100%', marginTop: '4px' }} onClick={onViewLeaderboard}>
        <Icon name="trophy" /> Classement
      </button>
    </section>
  );
}
