import './arena.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import { ArenaEngine } from '../../game/arena/engine';
import type { DuelSettings } from '../../game/arena/settings';
import type { MultimonInfo } from '../../game/multimon/roster';
import { Icon } from '../Icon';
import type { ArenaResult } from './arenaResult';
import { ArenaGauge, combatPops, outLabel } from './Gauges';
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

export const END_PAUSE_MS = 1200;
export const TICK_MS = 100;

/** Duel Time Attack ou Combat sur un seul téléphone : deux joueurs, chacun à son rythme. */
export function ArenaLocal({ tables, settings, players, effects, onEnd }: ArenaLocalProps) {
  const tableList = [...tables];
  const engine = useRef<ArenaEngine | null>(null);
  if (!engine.current) engine.current = new ArenaEngine(settings, players.map((p) => ({ multimonId: p.multimon.id, stage: p.stage, handicapMs: 0 })));
  const e = engine.current;
  const [, setFrame] = useState(0);
  const [pops, setPops] = useState<Map<number, PanelPop>>(new Map());
  const done = useRef(false);

  function refresh(): void {
    setFrame((f) => f + 1);
    if (!e.isOver || done.current) return;
    done.current = true;
    const ranking = e.ranking().map((r) => ({ name: players[r.player]!.name, detail: r.detail }));
    setTimeout(() => onEnd({ mode: settings.mode, ranking }), END_PAUSE_MS);
  }

  function answered(player: number, correct: boolean, reactionMs: number): boolean {
    if (!e.answer(player, correct, reactionMs)) return false;
    effects.flashScreen(correct ? 'green' : 'red');
    if (e.lastEvent) setPops(combatPops(e.lastEvent, Date.now()));
    refresh();
    return e.inPlay(player);
  }

  const p1 = usePacedPlayer(tableList, (ok, ms) => answered(0, ok, ms));
  const p2 = usePacedPlayer(tableList, (ok, ms) => answered(1, ok, ms));

  useEffect(() => {
    if (e.combat) return;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      e.tick(now - last);
      last = now;
      refresh();
    }, TICK_MS);
    return () => clearInterval(timer);
  }, []);

  const panel = (i: number, paced: typeof p1, rotated: boolean) => (
    <PacedPanel
      rotated={rotated}
      name={players[i]!.name}
      status={<ArenaGauge engine={e} player={i} multimon={players[i]!.multimon} />}
      view={paced.view}
      onAnswer={paced.answer}
      outLabel={outLabel(e.combat, e.fighters[i]!, e.clocks[i]!)}
      pop={pops.get(i) ?? null}
    />
  );

  return (
    <section class="screen active play-screen">
      <h1 class="neon-title play-title">
        <Icon name={e.combat ? 'sword' : 'fire'} /> {e.combat ? 'COMBAT' : 'TIME ATTACK'}
      </h1>
      <div class="duel-arena">
        {panel(1, p2, true)}
        {panel(0, p1, false)}
      </div>
    </section>
  );
}
