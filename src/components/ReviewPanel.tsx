import { useMemo } from 'preact/hooks';
import { factsToTrain, type Fact } from '../game/facts';
import { analyzeAnswers, type AnswerRecord } from '../game/review';
import { lastingWeaknesses, pushGame } from '../game/reviewHistory';
import { reviewLines, seconds, tableToTrain, type ReviewTone } from '../game/reviewText';
import { Icon, type IconName } from './Icon';
import { chestImage } from '../game/adventure/worldImages';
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
  /** Lance un niveau bonus sur ces calculs. */
  onBonus?: (facts: Fact[]) => void;
}

/**
 * Bilan de fin de partie : ce qu'il faut travailler, les calculs à retenir, le détail par table, et un
 * niveau bonus sur les calculs fragiles (3 × 7 et 7 × 3 comptent comme un seul calcul).
 */
export function ReviewPanel({ answers, onTrain, onBonus }: ReviewPanelProps) {
  // calculé une fois par partie : l'historique reçoit la partie à ce moment-là
  const { review, lines, train, facts } = useMemo(() => {
    const previous = pushGame(answers);
    const lasting = lastingWeaknesses(previous);
    const review = analyzeAnswers(answers);
    return { review, lines: reviewLines(review, lasting), train: tableToTrain(review, lasting), facts: factsToTrain(answers, previous) };
  }, [answers]);

  if (!answers.length) return null;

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

      {onBonus && facts.length > 0 ? (
        <button type="button" class="review-bonus" onClick={() => onBonus(facts)}>
          <span class="review-bonus-head">
            <Icon name="lightning" /> Niveau bonus <span class="review-bonus-x">évolution x2</span>
          </span>
          {chestImage('closed') && <img class="review-bonus-chest" src={chestImage('closed')} alt="" draggable={false} />}
          <span class="review-bonus-facts">
            {facts.map((f) => (
              <span key={`${f.a}x${f.b}`}>
                {f.a} × {f.b}
              </span>
            ))}
          </span>
        </button>
      ) : (
        train !== null && (
          <button type="button" class="btn-secondary btn-icon-text review-train" onClick={() => onTrain(train)}>
            <Icon name="barbell" /> Réviser la table de {train}
          </button>
        )
      )}

      <details class="review-details">
        <summary>Détail par table</summary>
        <div class="review-grid">
          <div class="review-row review-head">
            <span class="review-table">Table</span>
            <span>
              Réponses <i class="dot ok" /> juste <i class="dot ko" /> faux
            </span>
            <span class="review-time">Temps moyen</span>
          </div>
          {review.tables.map((t) => (
            <div key={t.table} class={`review-row${t.errors ? ' has-errors' : ''}`}>
              <span class="review-table">{t.table}</span>
              <span class="review-dots" aria-label={`${t.attempts - t.errors} justes sur ${t.attempts}`}>
                {t.results.map((ok, i) => (
                  <i key={i} class={`dot ${ok ? 'ok' : 'ko'}`} />
                ))}
                <b class="review-score">
                  {t.attempts - t.errors}/{t.attempts}
                </b>
              </span>
              <span class="review-time">{t.avgMs === null ? '–' : seconds(t.avgMs)}</span>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}
