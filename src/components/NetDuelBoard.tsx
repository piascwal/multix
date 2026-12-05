import { texteLatence } from '@piascwal/lan-kit';
import { tableDifficultyInfo } from '../game/difficulty';
import { DUEL_TARGET_SCORE, type DuelPlayer } from '../game/duel';
import type { NetDuelState } from '../net/useNetDuel';
import { DuelQcmPanel } from './DuelQcmPanel';
import { Icon } from './Icon';

interface NetDuelBoardProps {
  state: NetDuelState;
  /** Le joueur qui tient cet appareil : 1 chez l'hôte, 2 chez l'invité. */
  me: DuelPlayer;
  latencyMs: number | null;
  onAnswer: (value: number) => void;
}

/** Plateau d'un duel en réseau : l'adversaire en haut, la question au milieu, nos réponses en bas. */
export function NetDuelBoard({ state, me, latencyMs, onAnswer }: NetDuelBoardProps) {
  const other: DuelPlayer = me === 1 ? 2 : 1;
  const name = (p: DuelPlayer) => state.names[p - 1];
  const score = (p: DuelPlayer) => state.scores[p - 1];
  const q = state.question;

  if (!q) {
    return (
      <section class="screen active">
        <div class="net-waiting"><Icon name="hourglass" /> En attente de {name(1)}…</div>
      </section>
    );
  }

  const diff = tableDifficultyInfo(q.table);
  const revealed = state.roundWinner !== null ? q.table * q.multiplier : null;

  return (
    <section class="screen active play-screen">
      <h1 class="neon-title play-title">
        <Icon name="broadcast" /> DUEL EN RÉSEAU
      </h1>

      <div class="duel-arena">
        <div class={`duel-panel net-opponent${state.roundWinner === other ? ' duel-winner' : ''}`}>
          <div class="duel-panel-header">
            <span class="duel-player-name">{name(other)}</span>
            <span class="duel-player-score">
              {score(other)} / {DUEL_TARGET_SCORE}
            </span>
          </div>
          <div class="net-ping"><Icon name="wifi-high" /> {texteLatence(latencyMs)}</div>
          {state.roundWinner === other && <div class="net-round-note">{name(other)} a été plus rapide !</div>}
        </div>

        <div class="duel-question-bar">
          <div key={`q-${q.n}`} class="question-display pop">
            {q.table} × {q.multiplier}
          </div>
          <div class={`difficulty-tag diff-${diff.tier}`}>
            Table {q.table} · {diff.label}
          </div>
        </div>

        <div class={`duel-panel${state.roundWinner === me ? ' duel-winner' : ''}`}>
          <div class="duel-panel-header">
            <span class="duel-player-name">{name(me)}</span>
            <span class="duel-player-score">
              {score(me)} / {DUEL_TARGET_SCORE}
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
