import type { SetupStepId } from '../../game/setupSteps';
import { Icon, type IconName } from '../Icon';
import type { ChoiceOption } from './StepChoice';
import { ALL_TABLES, MAX_TABLE, MIN_TABLE } from '../../game/tables';

export interface RecapRow {
  step: SetupStepId;
  icon: IconName;
  label: string;
  value: string;
  /** Couleur de l'icône (ex. couleur du multimon). */
  color?: string | undefined;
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
  return { step, label, icon: opt?.icon ?? 'star', value: opt ? `${opt.label} · ${opt.hint}` : value };
}

export function tablesLabel(tables: ReadonlySet<number>): string {
  if (tables.size === ALL_TABLES.length) return `Toutes (${MIN_TABLE} à ${MAX_TABLE})`;
  return Array.from(tables)
    .sort((a, b) => a - b)
    .join(' · ');
}

/** Récapitulatif compact : toucher une ligne renvoie à son étape pour la modifier. */
export function StepRecap({ rows, onEdit }: StepRecapProps) {
  return (
    <div class="recap-list">
      {rows.map((row, i) => (
        <button
          key={row.step}
          type="button"
          class="recap-row"
          style={{ animationDelay: `${i * 70}ms`, color: row.color }}
          onClick={() => onEdit(row.step)}
        >
          <Icon name={row.icon} class="recap-icon" />
          <span class="recap-text">
            <span class="recap-label">{row.label}</span>
            <span class="recap-value">{row.value}</span>
          </span>
          <Icon name="caret-right" class="recap-edit" label="Modifier" />
        </button>
      ))}
    </div>
  );
}
