import type { ClockStanding } from '../../game/arena/clock';
import type { CombatEvent, Fighter } from '../../game/arena/combat';
import type { DuelSettings } from '../../game/arena/settings';
import type { MultimonInfo } from '../../game/multimon/roster';
import { Icon } from '../Icon';
import { MultimonAvatar } from '../multimon/MultimonAvatar';
import type { PanelPop } from './PacedPanel';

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

/** Texte qui jaillit sur les panneaux après un événement de combat, par joueur. */
export function combatPops(event: CombatEvent, key: number): Map<number, PanelPop> {
  const pops = new Map<number, PanelPop>();
  if (event.kind === 'miss') {
    pops.set(event.player, { key, text: event.ko ? 'K.O. !' : `-${event.damage}`, tone: 'hurt' });
  } else {
    pops.set(event.target, { key, text: `-${event.damage}${event.ko ? ' K.O. !' : ''}`, tone: event.strong ? 'strong' : 'hurt' });
    if (event.strong) pops.set(event.attacker, { key, text: 'Super efficace !', tone: 'info' });
  }
  return pops;
}

/** Mention en travers d'un joueur éliminé, sinon null. */
export function outLabel(combat: boolean, fighter: Fighter, clock: ClockStanding): string | null {
  if (combat) return fighter.koRank !== null ? 'K.O.' : null;
  return clock.outAtMs !== null ? 'Temps écoulé' : null;
}

/** La jauge d'un joueur selon le mode : vie de son multimon ou compteur. */
export function ArenaGauge({ engine, player, multimon }: { engine: GaugeSource; player: number; multimon: MultimonInfo }) {
  const f = engine.fighters[player]!;
  if (engine.combat) return <HpGauge multimon={multimon} stage={f.stage} hp={f.hp} maxHp={f.maxHp} />;
  return <ClockGauge leftMs={engine.clocks[player]!.leftMs} startMs={engine.settings.length * 1000} rate={engine.rate} />;
}

/** Ce qu'il faut pour dessiner les jauges : le moteur chez l'hôte, son reflet chez un invité. */
export interface GaugeSource {
  combat: boolean;
  settings: DuelSettings;
  fighters: readonly Fighter[];
  clocks: readonly ClockStanding[];
  rate: number;
}
