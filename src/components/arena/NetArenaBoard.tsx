import './arena.css';
import { texteLatence } from '@piascwal/lan-kit';
import { useEffect, useState } from 'preact/hooks';
import type { ArenaView } from '../../game/arena/view';
import { MULTIMONS, multimonById } from '../../game/multimon/roster';
import { handicapLabel } from '../../game/netDuel';
import { Icon } from '../Icon';
import { ArenaGauge, combatPops, outLabel } from './Gauges';
import { PacedPanel, type PanelPop } from './PacedPanel';
import { usePacedPlayer } from './usePacedPlayer';

interface NetArenaBoardProps {
  view: ArenaView;
  names: string[];
  gone: boolean[];
  handicaps: number[];
  me: number;
  tables: readonly number[];
  latencyMs: number | null;
  /** Envoie notre réponse ; faux si l'on est éliminé. */
  onAnswer: (correct: boolean, reactionMs: number) => boolean;
  effects: { flashScreen: (color: 'green' | 'red') => void };
}

/**
 * Time Attack ou combat en réseau : les jauges des autres en haut, qui bougent en
 * direct, et en bas notre panneau, avec nos propres questions.
 */
export function NetArenaBoard({ view, names, gone, handicaps, me, tables, latencyMs, onAnswer, effects }: NetArenaBoardProps) {
  const paced = usePacedPlayer(tables, (ok, ms) => {
    effects.flashScreen(ok ? 'green' : 'red');
    return onAnswer(ok, ms);
  });
  const [pop, setPop] = useState<PanelPop | null>(null);
  const [hitRival, setHitRival] = useState<number | null>(null);

  useEffect(() => {
    if (!view.ev) return;
    setPop(combatPops(view.ev, view.seq).get(me) ?? null);
    setHitRival(view.ev.kind === 'hit' && view.ev.target !== me ? view.ev.target : null);
  }, [view.seq]);

  const mon = (i: number) => multimonById(view.fighters[i]?.multimonId) ?? MULTIMONS[0]!;
  const myOut = outLabel(view.combat, view.fighters[me]!, view.clocks[me]!);
  const myHandicap = handicaps[me] ?? 0;

  return (
    <section class="screen active play-screen">
      <div class="arena-rivals">
        {names.map((name, i) =>
          i === me ? null : (
            <div
              key={`${i}-${i === hitRival ? view.seq : 0}`}
              class={`arena-rival${outLabel(view.combat, view.fighters[i]!, view.clocks[i]!) || gone[i] ? ' out' : ''}${i === hitRival ? ' hit' : ''}`}
            >
              <span class="arena-rival-name">{name}</span>
              <ArenaGauge engine={view} player={i} multimon={mon(i)} />
            </div>
          ),
        )}
        {latencyMs !== null && (
          <span class="net-ping">
            <Icon name="wifi-high" /> {texteLatence(latencyMs)}
          </span>
        )}
      </div>
      <div class="duel-arena">
        <PacedPanel
          name={myHandicap > 0 ? `${names[me]} +${handicapLabel(myHandicap)}` : (names[me] ?? '')}
          status={<ArenaGauge engine={view} player={me} multimon={mon(me)} />}
          view={paced.view}
          onAnswer={paced.answer}
          outLabel={myOut}
          pop={pop}
        />
      </div>
    </section>
  );
}
