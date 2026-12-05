import type { SetupStepId } from '../../game/setupSteps';
import type { ChoiceOption } from './StepChoice';

export interface RecapRow {
  step: SetupStepId;
  icon: string;
  label: string;
  value: string;
  hint?: string | undefined;
}

interface StepRecapProps {
  rows: readonly RecapRow[];
  onEdit: (step: SetupStepId) => void;
}

/** Ligne de récap d'une étape à choix : icône et libellé de l'option retenue. */
export function choiceRow<T extends string>(
  step: SetupStepId,
  label: string,
  options: readonly ChoiceOption<T>[],
  value: T
): RecapRow {
  const opt = options.find((o) => o.value === value);
  return { step, label, icon: opt?.icon ?? '❔', value: opt?.label ?? value, hint: opt?.hint };
}

export function tablesLabel(tables: ReadonlySet<number>): string {
  if (tables.size === 11) return 'Toutes (2 à 12)';
  return Array.from(tables)
    .sort((a, b) => a - b)
    .join(' · ');
}

/** Récapitulatif : chaque ligne renvoie à son étape pour la modifier. */
export function StepRecap({ rows, onEdit }: StepRecapProps) {
  return (
    <div class="recap-list">
      {rows.map((row, i) => (
        <button
          key={row.step}
          type="button"
          class="recap-row"
          style={{ animationDelay: `${i * 70}ms` }}
          onClick={() => onEdit(row.step)}
        >
          <span class="recap-icon">{row.icon}</span>
          <span class="recap-text">
            <span class="recap-label">{row.label}</span>
            <span class="recap-value">{row.value}</span>
            {row.hint && <span class="recap-hint">{row.hint}</span>}
          </span>
          <span class="recap-edit">Modifier</span>
        </button>
      ))}
    </div>
  );
}
