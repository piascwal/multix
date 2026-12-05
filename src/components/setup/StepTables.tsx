import { diversityMultiplierFor, tableDifficultyInfo } from '../../game/difficulty';
import { TablesGrid } from '../TablesGrid';

const ALL_TABLES_COUNT = 11;

interface StepTablesProps {
  tables: ReadonlySet<number>;
  onToggleTable: (table: number) => void;
  onSelectAll: (allSelected: boolean) => void;
}

function selectionInfoText(tables: ReadonlySet<number>): { text: string; multiplier: string } | null {
  const n = tables.size;
  if (n === 0) return null;
  const divMult = diversityMultiplierFor(n);
  const avgDiff = Array.from(tables).reduce((sum, t) => sum + tableDifficultyInfo(t).mult, 0) / n;
  const total = (divMult * avgDiff).toFixed(2);
  const focusNote = n === 1 ? ' · Mode focus : classement dédié à cette table' : '';
  return {
    text: `🌈 Diversité x${divMult.toFixed(2)} · 🎯 Difficulté x${avgDiff.toFixed(2)} → `,
    multiplier: `Multiplicateur total x${total}${focusNote}`,
  };
}

export function StepTables({ tables, onToggleTable, onSelectAll }: StepTablesProps) {
  const allSelected = tables.size === ALL_TABLES_COUNT;
  const info = selectionInfoText(tables);

  return (
    <div class="panel">
      <TablesGrid selected={tables} onToggle={onToggleTable} />
      <div class="difficulty-legend">
        <span>
          <span class="legend-dot" style={{ background: 'var(--green)' }} />
          Facile (2,5,10)
        </span>
        <span>
          <span class="legend-dot" style={{ background: 'var(--orange)' }} />
          Moyen ×1.2 points
        </span>
        <span>
          <span class="legend-dot" style={{ background: 'var(--red)' }} />
          Difficile ★ ×1.5 points
        </span>
      </div>
      <button type="button" class={`btn-select-all${allSelected ? ' on' : ''}`} onClick={() => onSelectAll(allSelected)}>
        {allSelected ? '❌ Tout désélectionner' : '✅ Tout sélectionner'}
      </button>
      <div class="selection-info">
        {info ? (
          <>
            {info.text}
            <strong>{info.multiplier}</strong>
          </>
        ) : (
          'Sélectionne au moins une table pour voir ton bonus de points.'
        )}
      </div>
    </div>
  );
}
