import type { DojoStatus } from '../../game/multimon/dojo';
import { MULTIMONS, type MultimonInfo } from '../../game/multimon/roster';
import { MultimonAvatar } from '../multimon/MultimonAvatar';
import './solo.css';

interface TeamRowProps {
  team: Record<string, DojoStatus>;
  current: string;
  onPick: (multimon: MultimonInfo) => void;
}

/** Fin de partie du dojo : rejouer tout de suite avec un autre multimon, ceux qui faiblissent en évidence. */
export function TeamRow({ team, current, onPick }: TeamRowProps) {
  return (
    <div class="panel team-row">
      <div class="section-label">Rejouer avec</div>
      <div class="team-row-list">
        {MULTIMONS.filter((m) => m.id !== current).map((m) => {
          const status = team[m.id]!;
          return (
            <button
              key={m.id}
              type="button"
              class={`hub-mm mood-${status.mood}`}
              style={{ '--mm-color': m.color }}
              onClick={() => onPick(m)}
              aria-label={`Rejouer avec ${m.stages[status.stage]}`}
            >
              <MultimonAvatar multimon={m} stage={status.stage} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
