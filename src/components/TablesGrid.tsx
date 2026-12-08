import { tableDifficultyInfo } from '../game/difficulty';
import { ALL_TABLES } from '../game/tables';

interface TablesGridProps {
  selected: ReadonlySet<number>;
  onToggle: (table: number) => void;
}

export function TablesGrid({ selected, onToggle }: TablesGridProps) {
  return (
    <div class="tables-grid">
      {ALL_TABLES.map((table) => {
        const diff = tableDifficultyInfo(table);
        const isSelected = selected.has(table);
        return (
          <button
            key={table}
            type="button"
            class={`table-badge diff-${diff.tier}${isSelected ? ' selected' : ''}`}
            title={`${diff.label} · points x${diff.mult}`}
            onClick={() => onToggle(table)}
          >
            {table}
          </button>
        );
      })}
    </div>
  );
}
