import './arena/arena.css';
import { useState } from 'preact/hooks';
import type { DuelSettings } from '../game/arena/settings';
import type { MultimonInfo } from '../game/multimon/roster';
import { isDefaultName } from '../game/netDuel';
import { DuelRulesPicker } from './arena/DuelRulesPicker';
import { MultimonPickRow } from './arena/MultimonPickRow';
import { TablesGrid } from './TablesGrid';
import { Icon } from './Icon';

interface DuelSetupProps {
  tables: ReadonlySet<number>;
  onToggleTable: (table: number) => void;
  defaultPlayer1Name: string;
  defaultPlayer2Name: string;
  settings: DuelSettings;
  onSettingsChange: (settings: DuelSettings) => void;
  /** Multimon des joueurs 1 et 2, pour le combat. */
  multimons: [MultimonInfo, MultimonInfo];
  onMultimonsChange: (multimons: [MultimonInfo, MultimonInfo]) => void;
  onStart: (player1Name: string, player2Name: string) => void;
  onBack: () => void;
}

export function DuelSetup(props: DuelSetupProps) {
  const { tables, onToggleTable, defaultPlayer1Name, defaultPlayer2Name, settings, multimons, onMultimonsChange, onStart, onBack } = props;
  const [player1Name, setPlayer1Name] = useState(defaultPlayer1Name);
  const [player2Name, setPlayer2Name] = useState(defaultPlayer2Name);
  const [error, setError] = useState('');

  function handleStart() {
    if (tables.size === 0) {
      setError('Sélectionne au moins une table de multiplication !');
      return;
    }
    if (isDefaultName(player1Name) || isDefaultName(player2Name)) {
      setError('Saisissez vos deux pseudos !');
      return;
    }
    setError('');
    onStart(player1Name.trim(), player2Name.trim());
  }

  return (
    <section class="screen active">
      <h1 class="neon-title" style={{ fontSize: 'clamp(24px,6vw,38px)' }}>
        <Icon name="sword" /> MODE DUEL
      </h1>

      <div class="panel">
        <div class="section-label">
          <span class="dot" />
          Choisissez vos tables
        </div>
        <TablesGrid selected={tables} onToggle={onToggleTable} />
        <div class="difficulty-legend">
          <span>
            <span class="legend-dot" style={{ background: 'var(--green)' }} />
            Facile (2,5,10)
          </span>
          <span>
            <span class="legend-dot" style={{ background: 'var(--orange)' }} />
            Moyen
          </span>
          <span>
            <span class="legend-dot" style={{ background: 'var(--red)' }} />
            Difficile
          </span>
        </div>
      </div>

      <div class="panel">
        <div class="section-label">
          <span class="dot" />
          Partie
        </div>
        <DuelRulesPicker settings={settings} onChange={props.onSettingsChange} />
      </div>

      <div class="panel">
        <div class="section-label">
          <span class="dot" />
          Joueurs
        </div>
        <input
          type="text"
          class="text-input"
          maxLength={15}
          placeholder="Joueur 1 — en bas du téléphone"
          value={player1Name}
          onInput={(e) => setPlayer1Name((e.target as HTMLInputElement).value)}
          style={{ marginBottom: '10px' }}
        />
        <input
          type="text"
          class="text-input"
          maxLength={15}
          placeholder="Joueur 2 — en haut, face au joueur 1"
          value={player2Name}
          onInput={(e) => setPlayer2Name((e.target as HTMLInputElement).value)}
        />
        {settings.mode === 'combat' && (
          <div class="duel-mm-picks">
            <MultimonPickRow
              label={player1Name.trim() || 'Joueur 1'}
              selected={multimons[0]}
              onChange={(m) => onMultimonsChange([m, multimons[1]])}
            />
            <MultimonPickRow
              label={player2Name.trim() || 'Joueur 2'}
              selected={multimons[1]}
              onChange={(m) => onMultimonsChange([multimons[0], m])}
            />
          </div>
        )}
      </div>

      <div class="hint-error">{error}</div>
      <button type="button" class="btn-start" onClick={handleStart}>
        <Icon name="sword" /> COMMENCER LE DUEL
      </button>
      <div class="selection-info" style={{ marginTop: '12px', textAlign: 'center' }}>
        Posez le téléphone à plat, un joueur à chaque bout : l'écran du haut est retourné.
      </div>
      <button type="button" class="btn-secondary" style={{ width: '100%', marginTop: '12px' }} onClick={onBack}>
        <Icon name="caret-left" /> Retour au menu
      </button>
    </section>
  );
}
