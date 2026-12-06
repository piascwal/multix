import './arena.css';
import { texteLatence } from '@piascwal/lan-kit';
import { useEffect, useState } from 'preact/hooks';
import { tableDifficultyInfo } from '../../game/difficulty';
import { MULTIMONS, multimonById } from '../../game/multimon/roster';
import { handicapLabel } from '../../game/netDuel';
import type { NetGameState } from '../../net/useNetDuel';
import { DuelQcmPanel } from '../DuelQcmPanel';
import { Icon } from '../Icon';
import { combatPops, HpGauge } from './Gauges';
import type { PanelPop } from './PacedPanel';

interface NetCombatBoardProps {
  state: NetGameState;
  latencyMs: number | null;
  onAnswer: (value: number) => void;
}

/**
 * Combat de multimon en réseau : la même question pour tous, comme en course.
 * En haut, la vie des multimons adverses ; au milieu, la question ; en bas, notre
 * multimon et nos réponses. Le plus rapide attaque, les autres voient la réponse.
 */
export function NetCombatBoard({ state, latencyMs, onAnswer }: NetCombatBoardProps) {
  const { me, names, gone, handicaps, roundWinner, question: q } = state;
  const view = state.arena!;
  const [pop, setPop] = useState<PanelPop | null>(null);
  const [hitRival, setHitRival] = useState<number | null>(null);

  useEffect(() => {
    if (!view.ev) return;
    setPop(combatPops(view.ev, view.seq).get(me) ?? null);
    setHitRival(view.ev.kind === 'hit' && view.ev.target !== me ? view.ev.target : null);
  }, [view.seq]);

  const mon = (i: number) => multimonById(view.fighters[i]?.multimonId) ?? MULTIMONS[0]!;
  const gauge = (i: number) => {
    const f = view.fighters[i]!;
    return <HpGauge multimon={mon(i)} stage={f.stage} hp={f.hp} maxHp={f.maxHp} />;
  };
  const ko = (i: number) => view.fighters[i]?.koRank !== null;
  const myHandicap = handicaps[me] ?? 0;

  return (
    <section class="screen active play-screen">
      <div class="arena-rivals">
        {names.map((name, i) =>
          i === me ? null : (
            <div
              key={`${i}-${i === hitRival ? view.seq : 0}`}
              class={`arena-rival${ko(i) || gone[i] ? ' out' : ''}${i === hitRival ? ' hit' : ''}${roundWinner === i ? ' win' : ''}`}
            >
              <span class="arena-rival-name">{name}</span>
              {gauge(i)}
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
        {q ? (
          <div class="duel-question-bar">
            <div key={`q-${q.n}`} class="question-display pop">
              {q.table} × {q.multiplier}
            </div>
            <div class={`difficulty-tag diff-${tableDifficultyInfo(q.table).tier}`}>
              {roundWinner !== null && roundWinner !== me ? `${names[roundWinner]} attaque !` : `Table ${q.table}`}
            </div>
          </div>
        ) : (
          <div class="net-waiting">
            <Icon name="hourglass" /> En attente de {names[0]}…
          </div>
        )}

        <div class={`duel-panel paced-panel${roundWinner === me ? ' duel-winner' : ''}${ko(me) ? ' paced-out' : ''}`}>
          <div class="duel-panel-header duel-panel-header--hp">
            <span class="duel-player-name">
              {names[me]}
              {myHandicap > 0 && <span class="net-handicap"> +{handicapLabel(myHandicap)}</span>}
            </span>
            {gauge(me)}
          </div>
          {q && (
            <DuelQcmPanel
              options={q.options}
              wrongAttempts={state.wrong}
              revealedCorrectValue={roundWinner !== null ? q.table * q.multiplier : null}
              locked={state.answered || ko(me)}
              onAnswer={onAnswer}
            />
          )}
          {pop && (
            <div key={pop.key} class={`paced-pop paced-pop--${pop.tone}`}>
              {pop.text}
            </div>
          )}
          {ko(me) && <div class="paced-out-label">K.O.</div>}
        </div>
      </div>
    </section>
  );
}
