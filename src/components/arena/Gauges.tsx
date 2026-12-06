import type { MultimonInfo } from '../../game/multimon/roster';
import { Icon } from '../Icon';
import { MultimonAvatar } from '../multimon/MultimonAvatar';

/** Compteur d'un joueur en Time Attack : secondes restantes et barre qui fond. */
export function ClockGauge({ leftMs, startMs, rate }: { leftMs: number; startMs: number; rate: number }) {
  const seconds = Math.ceil(leftMs / 1000);
  const ratio = Math.min(1, leftMs / startMs);
  const tone = seconds <= 5 ? ' danger' : seconds <= 10 ? ' warn' : '';
  return (
    <div class={`gauge${tone}`}>
      <span class="gauge-value">
        <Icon name="timer" /> {seconds} s
      </span>
      <div class="gauge-bar">
        <div class="gauge-fill" style={{ width: `${ratio * 100}%` }} />
      </div>
      {rate > 1 && <span class="gauge-rate">×{rate.toFixed(2).replace(/0$/, '')}</span>}
    </div>
  );
}

/** Vie du multimon d'un joueur en combat. */
export function HpGauge({ multimon, stage, hp, maxHp }: { multimon: MultimonInfo; stage: number; hp: number; maxHp: number }) {
  const ratio = maxHp > 0 ? hp / maxHp : 0;
  const tone = ratio <= 0.25 ? ' danger' : ratio <= 0.5 ? ' warn' : '';
  return (
    <div class={`gauge gauge--hp${tone}`} style={{ '--mm-color': multimon.color, '--mm-accent': multimon.accent }}>
      <MultimonAvatar multimon={multimon} stage={stage} class="gauge-avatar" />
      <div class="gauge-body">
        <span class="gauge-value">
          {multimon.stages[stage] ?? multimon.name} <Icon name={multimon.icon} />
          <span class="gauge-hp">
            {hp} / {maxHp} PV
          </span>
        </span>
        <div class="gauge-bar">
          <div class="gauge-fill" style={{ width: `${ratio * 100}%` }} />
        </div>
      </div>
    </div>
  );
}
