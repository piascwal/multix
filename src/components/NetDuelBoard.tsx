import { texteLatence } from '@piascwal/lan-kit';
import { tableDifficultyInfo } from '../game/difficulty';
import type { NetGameState } from '../net/useNetDuel';
import { DuelQcmPanel } from './DuelQcmPanel';
import { Icon } from './Icon';
import { HandicapBar, outcomeClass, RoundBadge, useHandicapGate } from './RoundFeedback';

interface NetDuelBoardProps {
  state: NetGameState;
  /** Ping vers l'hôte, chez un invité ; null chez l'hôte. */
  latencyMs: number | null;
  onAnswer: (value: number) => void;
}

/** Plateau d'une partie multi : les autres joueurs en haut, la question au milieu, nos réponses en bas. */
export function NetDuelBoard({ state, latencyMs, onAnswer }: NetDuelBoardProps) {
  const { me, names, scores, gone, handicaps, roundWinner } = state;
  const q = state.question;
  const myHandicap = handicaps[me] ?? 0;
  const open = useHandicapGate(q?.n ?? -1, myHandicap);

  if (!q) {
    return (
      <section class="screen active">
        <div class="net-waiting">
          <Icon name="hourglass" /> En attente de {names[0]}…
        </div>
      </section>
    );
  }

  const diff = tableDifficultyInfo(q.table);
  const revealed = roundWinner !== null ? q.table * q.multiplier : null;

  return (
    <section class="screen active play-screen">
      <div class="net-scoreboard">
        {names.map((name, i) => (
          <div
            key={`${i}-${roundWinner === i ? q.n : 0}`}
            class={`net-score${i === me ? ' net-score--me' : ''}${roundWinner === i ? ' net-score--win' : ''}${gone[i] ? ' net-score--gone' : ''}`}
          >
            <span class="net-score-name">{i === me ? 'Toi' : name}</span>
            <span class="net-score-points">{scores[i] ?? 0}</span>
          </div>
        ))}
        <span class="net-score-target">
          <Icon name="flag-checkered" /> {state.rules.length}
        </span>
        {latencyMs !== null && (
          <span class="net-ping">
            <Icon name="wifi-high" /> {texteLatence(latencyMs)}
          </span>
        )}
      </div>

      <div class="duel-arena">
        <div class="duel-question-bar">
          <div key={`q-${q.n}`} class="question-display pop">
            {q.table} × {q.multiplier}
          </div>
          <div class={`difficulty-tag diff-${diff.tier}`}>
            Table {q.table} · {diff.label}
          </div>
        </div>

        <div class={`duel-panel${outcomeClass(roundWinner, me)}`} key={`p-${roundWinner === null ? 0 : q.n}`}>
          {roundWinner === null && <HandicapBar questionKey={q.n} handicapMs={myHandicap} open={open} />}
          <DuelQcmPanel
            options={q.options}
            wrongAttempts={state.wrong}
            revealedCorrectValue={revealed}
            locked={state.answered || !open}
            onAnswer={onAnswer}
          />
          <RoundBadge roundWinner={roundWinner} me={me} names={names} won="+1 !" lost="+1" />
        </div>
      </div>
    </section>
  );
}
