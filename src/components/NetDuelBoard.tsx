import { texteLatence } from '@piascwal/lan-kit';
import { tableDifficultyInfo } from '../game/difficulty';
import { handicapLabel } from '../game/netDuel';
import type { NetGameState } from '../net/useNetDuel';
import { DuelQcmPanel } from './DuelQcmPanel';
import { Icon } from './Icon';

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
  const myHandicap = handicaps[me] ?? 0;

  return (
    <section class="screen active play-screen">
      <div class="net-scoreboard">
        {names.map((name, i) =>
          i === me ? null : (
            <div key={i} class={`net-score${roundWinner === i ? ' net-score--win' : ''}${gone[i] ? ' net-score--gone' : ''}`}>
              <span class="net-score-name">{name}</span>
              <span class="net-score-points">{scores[i] ?? 0}</span>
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
        <div class="duel-question-bar">
          <div key={`q-${q.n}`} class="question-display pop">
            {q.table} × {q.multiplier}
          </div>
          <div class={`difficulty-tag diff-${diff.tier}`}>
            {roundWinner !== null && roundWinner !== me ? `${names[roundWinner]} a été plus rapide !` : `Table ${q.table} · ${diff.label}`}
          </div>
        </div>

        <div class={`duel-panel${roundWinner === me ? ' duel-winner' : ''}`}>
          <div class="duel-panel-header">
            <span class="duel-player-name">
              {names[me]}
              {myHandicap > 0 && <span class="net-handicap"> +{handicapLabel(myHandicap)}</span>}
            </span>
            <span class="duel-player-score">
              {scores[me] ?? 0} / {state.rules.target}
            </span>
          </div>
          <DuelQcmPanel
            options={q.options}
            wrongAttempts={state.wrong}
            revealedCorrectValue={revealed}
            locked={state.answered}
            onAnswer={onAnswer}
          />
        </div>
      </div>
    </section>
  );
}
