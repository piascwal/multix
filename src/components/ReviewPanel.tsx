import { useMemo } from 'preact/hooks';
import { analyzeAnswers, type AnswerRecord } from '../game/review';
import { lastingWeaknesses, pushGame } from '../game/reviewHistory';
import { reviewLines, seconds, tableToTrain, type ReviewTone } from '../game/reviewText';
import { Icon, type IconName } from './Icon';
import './ReviewPanel.css';

const TONE_ICON: Record<ReviewTone, IconName> = {
  focus: 'target',
  slow: 'hourglass',
  lasting: 'brain',
  fatigue: 'timer',
  strength: 'star',
  good: 'check-circle',
};

interface ReviewPanelProps {
  answers: readonly AnswerRecord[];
  /** Lance une partie sur cette seule table. */
  onTrain: (table: number) => void;
}

/** Bilan de fin de partie : ce qu'il faut travailler, les calculs à retenir, le détail par table. */
export function ReviewPanel({ answers, onTrain }: ReviewPanelProps) {
  // calculé une fois par partie : l'historique reçoit la partie à ce moment-là
  const { review, lines, train } = useMemo(() => {
    const lasting = lastingWeaknesses(pushGame(answers));
    const review = analyzeAnswers(answers);
    return { review, lines: reviewLines(review, lasting), train: tableToTrain(review, lasting) };
  }, [answers]);

  if (!answers.length) return null;
  const slowest = Math.max(...review.tables.map((t) => t.avgMs ?? 0), 1);

  return (
    <div class="panel review">
      <div class="section-label">
        <Icon name="brain" /> Ton bilan
      </div>

      <ul class="review-lines">
        {lines.map((line) => (
          <li key={line.text} class={`review-line tone-${line.tone}`}>
            <Icon name={TONE_ICON[line.tone]} />
            <span>{line.text}</span>
          </li>
        ))}
      </ul>

      {review.missed.length > 0 && (
        <div class="review-facts" aria-label="Calculs à retenir">
          {review.missed.map((f) => (
            <span key={`${f.a}x${f.b}`} class="review-fact">
              <b>
                {f.a} × {f.b} = {f.result}
              </b>
              {f.confusedWith && (
                <small>
                  pas {f.confusedWith.value} ({f.confusedWith.a} × {f.confusedWith.b})
                </small>
              )}
            </span>
          ))}
        </div>
      )}

      <details class="review-details">
        <summary>Détail par table</summary>
        <div class="review-grid">
          {review.tables.map((t) => (
            <div key={t.table} class={`review-row${t.errors ? ' has-errors' : ''}`}>
              <span class="review-table">{t.table}</span>
              <span class="review-bar">
                <span style={{ width: `${((t.avgMs ?? 0) / slowest) * 100}%` }} />
              </span>
              <span class="review-time">{t.avgMs === null ? '–' : seconds(t.avgMs)}</span>
              <span class="review-score">
                {t.attempts - t.errors}/{t.attempts}
              </span>
            </div>
          ))}
        </div>
      </details>

      {train !== null && (
        <button type="button" class="btn-secondary btn-icon-text review-train" onClick={() => onTrain(train)}>
          <Icon name="barbell" /> Réviser la table de {train}
        </button>
      )}
    </div>
  );
}
