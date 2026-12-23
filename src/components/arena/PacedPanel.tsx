import { Calcul } from '../Calcul';
import type { ComponentChildren } from 'preact';
import { tableDifficultyInfo } from '../../game/difficulty';
import { DuelQcmPanel } from '../DuelQcmPanel';
import type { PacedView } from './usePacedPlayer';

/** Dégâts ou message qui jaillit sur le panneau d'un joueur ; `key` relance l'animation. */
export interface PanelPop {
  key: number;
  text: string;
  tone: 'hurt' | 'strong' | 'info';
}

interface PacedPanelProps {
  name: string;
  /** Jauge du joueur : compteur (Time Attack) ou vie de son multimon (combat). */
  status: ComponentChildren;
  /** Absent : panneau d'un adversaire en réseau, sans questions. */
  view?: PacedView;
  onAnswer?: (value: number) => void;
  /** Panneau du haut en duel sur un seul téléphone : retourné pour le joueur d'en face. */
  rotated?: boolean;
  /** Texte en travers du panneau une fois le joueur éliminé (« K.O. », « Temps écoulé »). */
  outLabel?: string | null;
  pop?: PanelPop | null;
  compact?: boolean;
}

/** Panneau d'un joueur qui avance à son rythme : sa jauge, sa question, ses quatre choix. */
export function PacedPanel({ name, status, view, onAnswer, rotated, outLabel, pop, compact }: PacedPanelProps) {
  const cls = ['duel-panel', 'paced-panel'];
  if (rotated) cls.push('duel-panel--rotated');
  if (outLabel) cls.push('paced-out');
  if (compact) cls.push('paced-compact');
  const q = view?.question;
  const diff = q ? tableDifficultyInfo(q.table) : null;

  return (
    <div class={cls.join(' ')}>
      <div class="duel-panel-header">
        <span class="duel-player-name">{name}</span>
      </div>
      <div class="paced-status">{status}</div>
      {q && diff && view && onAnswer && (
        <>
          <div class="paced-question">
            <div key={`q-${q.n}`} class="question-display pop">
              <Calcul text={`${q.table} × ${q.multiplier}`} />
            </div>
            <div class={`difficulty-tag diff-${diff.tier}`}>Table {q.table}</div>
          </div>
          <DuelQcmPanel
            options={q.options}
            wrongAttempts={view.wrong === null ? new Set() : new Set([view.wrong])}
            revealedCorrectValue={view.revealed ? q.table * q.multiplier : null}
            locked={Boolean(outLabel)}
            onAnswer={onAnswer}
          />
        </>
      )}
      {pop && (
        <div key={pop.key} class={`paced-pop paced-pop--${pop.tone}`}>
          {pop.text}
        </div>
      )}
      {outLabel && <div class="paced-out-label">{outLabel}</div>}
    </div>
  );
}
