import './RaceTrack.css';
import type { ComponentChildren } from 'preact';
import type { MonPick } from '../game/arena/netArena';
import { MULTIMONS, multimonById } from '../game/multimon/roster';
import { MultimonAvatar } from './multimon/MultimonAvatar';

interface RaceTrackProps {
  names: string[];
  scores: number[];
  target: number;
  mons: (MonPick | null)[];
  me: number;
  roundWinner: number | null;
  gone: boolean[];
  /** En plus, en bas à droite de la piste (le ping chez un invité). */
  children?: ComponentChildren;
}

/**
 * La course vue comme une piste : un couloir par joueur, son multimon avance
 * d'un cran à chaque point vers la ligne d'arrivée. Tous au même niveau, le
 * nôtre en cyan.
 */
export function RaceTrack({ names, scores, target, mons, me, roundWinner, gone, children }: RaceTrackProps) {
  return (
    <div class="race-track" style={{ '--lanes': names.length }}>
      {names.map((name, i) => {
        const pick = mons[i];
        const m = multimonById(pick?.id) ?? MULTIMONS[i % MULTIMONS.length]!;
        const progress = Math.min(1, (scores[i] ?? 0) / Math.max(1, target));
        const cls = `race-lane${i === me ? ' race-lane--me' : ''}${roundWinner === i ? ' race-lane--win' : ''}${gone[i] ? ' race-lane--gone' : ''}`;
        return (
          <div key={i} class={cls} style={{ '--mm-color': m.color }}>
            <span class="race-lane-name">{i === me ? 'Toi' : name}</span>
            <div class="race-lane-road">
              <div class="race-runner" style={{ '--p': progress }}>
                <MultimonAvatar multimon={m} stage={pick?.stage ?? 0} />
              </div>
              <span class="race-lane-score">{scores[i] ?? 0}</span>
            </div>
          </div>
        );
      })}
      <div class="race-finish-label">{target}</div>
      {children}
    </div>
  );
}
