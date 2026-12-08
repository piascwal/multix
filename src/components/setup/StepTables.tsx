import { diversityMultiplierFor, tableDifficultyInfo } from '../../game/difficulty';
import { Icon } from '../Icon';
import { TablesGrid } from '../TablesGrid';
import { ALL_TABLES } from '../../game/tables';

const ALL_TABLES_COUNT = ALL_TABLES.length;

interface StepTablesProps {
  tables: ReadonlySet<number>;
  onToggleTable: (table: number) => void;
  onSelectAll: (allSelected: boolean) => void;
}

/** Multiplicateur de points de la sélection (diversité × difficulté moyenne), ou null sans table. */
export function selectionMultiplier(tables: ReadonlySet<number>): number | null {
  const n = tables.size;
  if (n === 0) return null;
  const avgDiff = Array.from(tables).reduce((sum, t) => sum + tableDifficultyInfo(t).mult, 0) / n;
  return diversityMultiplierFor(n) * avgDiff;
}

export function StepTables({ tables, onToggleTable, onSelectAll }: StepTablesProps) {
  const allSelected = tables.size === ALL_TABLES_COUNT;
  const mult = selectionMultiplier(tables);

  return (
    <div class="panel tables-panel">
      <TablesGrid selected={tables} onToggle={onToggleTable} />
      <div class="tables-footer">
        <div class="difficulty-legend">
          <span>
            <span class="legend-dot" style={{ background: 'var(--green)' }} />
            Facile
          </span>
          <span>
            <span class="legend-dot" style={{ background: 'var(--orange)' }} />
            Moyen ×1.2
          </span>
          <span>
            <span class="legend-dot" style={{ background: 'var(--red)' }} />
            Difficile ×1.5
          </span>
        </div>
        <button
          type="button"
          class={`chip-all${allSelected ? ' on' : ''}`}
          aria-pressed={allSelected}
          onClick={() => onSelectAll(allSelected)}
        >
          <Icon name="check-circle" /> Toutes
        </button>
      </div>
      {mult !== null && (
        <div class="bonus-pill" title="Multiplicateur de points : plus de tables et des tables plus dures rapportent plus">
          <Icon name="lightning" /> Points ×{mult.toFixed(2)}
          {tables.size === 1 && <span class="bonus-focus"> · classement de la table</span>}
        </div>
      )}
    </div>
  );
}
