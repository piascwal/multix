import './arena.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import { afterAnswer, clockIsOver, clockRanking, drain, drainRate, type ClockStanding } from '../../game/arena/clock';
import { applyHit, applyMiss, combatIsOver, combatRanking, createFighter, type CombatEvent, type Fighter } from '../../game/arena/combat';
import type { DuelSettings } from '../../game/arena/settings';
import type { MultimonInfo } from '../../game/multimon/roster';
import { Icon } from '../Icon';
import type { ArenaResult } from './arenaResult';
import { ClockGauge, HpGauge } from './Gauges';
import { PacedPanel, type PanelPop } from './PacedPanel';
import { usePacedPlayer } from './usePacedPlayer';

export interface LocalFighter {
  name: string;
  multimon: MultimonInfo;
  stage: number;
}

interface ArenaLocalProps {
  tables: ReadonlySet<number>;
  settings: DuelSettings;
  /** Joueur 1 (en bas), joueur 2 (en haut, retourné). */
  players: [LocalFighter, LocalFighter];
  effects: { flashScreen: (color: 'green' | 'red') => void };
  onEnd: (result: ArenaResult) => void;
}

const END_PAUSE_MS = 1200;
const TICK_MS = 100;

/** Texte qui jaillit sur un panneau après un événement de combat. */
export function combatPops(event: CombatEvent, key: number): Map<number, PanelPop> {
  const pops = new Map<number, PanelPop>();
  if (event.kind === 'miss') {
    pops.set(event.player, { key, text: event.ko ? 'K.O. !' : `-${event.damage}`, tone: 'hurt' });
  } else {
    const text = `-${event.damage}${event.ko ? ' K.O. !' : ''}`;
    pops.set(event.target, { key, text, tone: event.strong ? 'strong' : 'hurt' });
    if (event.strong) pops.set(event.attacker, { key, text: 'Super efficace !', tone: 'info' });
  }
  return pops;
}

/** Duel Time Attack ou Combat sur un seul téléphone : deux joueurs, chacun à son rythme. */
export function ArenaLocal({ tables, settings, players, effects, onEnd }: ArenaLocalProps) {
  const tableList = [...tables];
  const combat = settings.mode === 'combat';
  const startMs = settings.length * 1000;
  const [fighters, setFighters] = useState<Fighter[]>(() =>
    players.map((p) => createFighter(p.multimon.id, p.stage, settings.length)),
  );
  const [clocks, setClocks] = useState<ClockStanding[]>(() => players.map(() => ({ leftMs: startMs, correct: 0, outAtMs: null })));
  const [pops, setPops] = useState<Map<number, PanelPop>>(new Map());
  const live = useRef({ fighters, clocks, startedAt: performance.now(), over: false, popKey: 0 }).current;

  function finish(): void {
    if (live.over) return;
    live.over = true;
    p1.stop();
    p2.stop();
    const ranking = combat
      ? combatRanking(live.fighters).map((i) => ({
          name: players[i]!.name,
          detail: live.fighters[i]!.koRank === null ? `${live.fighters[i]!.hp} PV` : 'K.O.',
        }))
      : clockRanking(live.clocks).map((i) => ({
          name: players[i]!.name,
          detail: `${live.clocks[i]!.correct} bonnes réponses`,
        }));
    setTimeout(() => onEnd({ mode: settings.mode, ranking }), END_PAUSE_MS);
  }

  function answered(player: number, correct: boolean, reactionMs: number): boolean {
    if (live.over) return false;
    effects.flashScreen(correct ? 'green' : 'red');
    if (combat) {
      const r = correct ? applyHit(live.fighters, player, reactionMs) : applyMiss(live.fighters, player);
      if (!r) return false;
      live.fighters = r.fighters;
      setFighters(r.fighters);
      setPops(combatPops(r.event, ++live.popKey));
      if (combatIsOver(r.fighters)) finish();
      return r.fighters[player]!.koRank === null && !live.over;
    }
    const c = live.clocks[player]!;
    if (c.outAtMs !== null) return false;
    live.clocks = live.clocks.map((x, i) =>
      i === player ? { ...x, leftMs: afterAnswer(x.leftMs, correct, reactionMs), correct: x.correct + (correct ? 1 : 0) } : x,
    );
    setClocks(live.clocks);
    return true;
  }

  const p1 = usePacedPlayer(tableList, (ok, ms) => answered(0, ok, ms));
  const p2 = usePacedPlayer(tableList, (ok, ms) => answered(1, ok, ms));

  useEffect(() => {
    if (combat) return;
    let last = performance.now();
    const timer = setInterval(() => {
      if (live.over) return;
      const now = performance.now();
      const elapsed = now - live.startedAt;
      live.clocks = live.clocks.map((c) => {
        if (c.outAtMs !== null) return c;
        const leftMs = drain(c.leftMs, elapsed, now - last);
        return leftMs > 0 ? { ...c, leftMs } : { ...c, leftMs: 0, outAtMs: elapsed };
      });
      last = now;
      live.clocks.forEach((c, i) => c.outAtMs !== null && (i === 0 ? p1 : p2).stop());
      setClocks(live.clocks);
      if (clockIsOver(live.clocks)) finish();
    }, TICK_MS);
    return () => clearInterval(timer);
  }, []);

  const rate = drainRate(performance.now() - live.startedAt);
  const status = (i: number) =>
    combat ? (
      <HpGauge multimon={players[i]!.multimon} stage={players[i]!.stage} hp={fighters[i]!.hp} maxHp={fighters[i]!.maxHp} />
    ) : (
      <ClockGauge leftMs={clocks[i]!.leftMs} startMs={startMs} rate={rate} />
    );
  const out = (i: number) =>
    combat ? (fighters[i]!.koRank !== null ? 'K.O.' : null) : clocks[i]!.outAtMs !== null ? 'Temps écoulé' : null;

  return (
    <section class="screen active play-screen">
      <h1 class="neon-title play-title">
        <Icon name={combat ? 'sword' : 'fire'} /> {combat ? 'COMBAT' : 'TIME ATTACK'}
      </h1>
      <div class="duel-arena">
        <PacedPanel
          rotated
          name={players[1].name}
          status={status(1)}
          view={p2.view}
          onAnswer={p2.answer}
          outLabel={out(1)}
          pop={pops.get(1) ?? null}
        />
        <PacedPanel
          name={players[0].name}
          status={status(0)}
          view={p1.view}
          onAnswer={p1.answer}
          outLabel={out(0)}
          pop={pops.get(0) ?? null}
        />
      </div>
    </section>
  );
}
