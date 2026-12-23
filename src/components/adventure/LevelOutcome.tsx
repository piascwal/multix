import { useEffect, useMemo, useState } from 'preact/hooks';
import { playBonusSound, playRecordFanfare } from '../../game/audio';
import { LEVELS, ZONES, companionFor, type Level } from '../../game/adventure/levels';
import { loadAdventure } from '../../game/adventure/progress';
import { MultimonAvatar } from '../multimon/MultimonAvatar';
import { bestStage, loadCollection } from '../../game/multimon/collection';
import { multimonById } from '../../game/multimon/roster';
import { analyzeAnswers } from '../../game/review';
import type { GameResult } from '../../game/types';
import { Icon } from '../Icon';
import { RevealOverlay } from '../multimon/RevealOverlay';
import { RecruitOverlay } from './RecruitOverlay';
import { growthScale } from '../../game/multimon/growth';
import { Guardian, Party, ZoneBadge } from './WorldArt';
import { Scene } from '../scene/Scene';

interface LevelOutcomeProps {
  level: Level;
  result: GameResult;
  /** Étoiles gagnées (0 : niveau perdu). */
  stars: number;
  /** Premier succès sur ce niveau : rencontre ou évolution du multimon de la zone. */
  firstWin: boolean;
  /** Évolution découverte avant ce niveau (pour l'étiquette « nouveau »). */
  previousBest: number;
  onContinue: () => void;
  onRetry: () => void;
  onConfetti: () => void;
}

/** Fin d'un niveau d'aventure : étoiles qui tombent une à une, rencontre ou évolution, ou « presque ! ». */
export function LevelOutcome({ level, result, stars, firstWin, previousBest, onContinue, onRetry, onConfetti }: LevelOutcomeProps) {
  const won = stars > 0;
  const zoneMm = multimonById(ZONES[level.zone]!.multimonId)!;
  const [show, setShow] = useState<'stars' | 'recruit' | 'evolve' | 'done'>('stars');
  const missed = useMemo(() => analyzeAnswers(result.answers).missed, [result]);
  const errors = result.questionsTotal - result.questionsCorrect;
  const last = level.index === LEVELS.length - 1;
  const hero = useMemo(() => companionFor(loadAdventure().stars, level), [level]);
  const heroInfo = hero ? multimonById(hero.multimonId) : undefined;
  // pas de surprise gâchée : la rencontre ou l'évolution ne se voit qu'après son animation
  const pending = firstWin && show !== 'done';
  // avant la révélation, le compagnon garde la taille et l'allure de sa forme d'avant
  const heroStage = pending && level.step > 0 ? level.step - 1 : (hero?.stage ?? 0);

  useEffect(() => {
    if (!won) return;
    const sounds = Array.from({ length: stars }, (_, i) => setTimeout(playBonusSound, 450 + i * 380));
    const next = setTimeout(() => {
      if (firstWin) setShow(level.step === 0 ? 'recruit' : 'evolve');
      else setShow('done');
      if (last && firstWin) {
        playRecordFanfare();
        onConfetti();
      }
    }, 600 + stars * 380 + 500);
    return () => [...sounds, next].forEach(clearTimeout);
  }, []);

  const style = { '--mm-color': zoneMm.color, '--mm-accent': zoneMm.accent };

  return (
    <section class={`screen active level-outcome ${won ? 'win' : 'lose'}`} style={style}>
      <div class="full-scene">
        <Scene zone={ZONES[level.zone]!.id} height={780} horizon={0.56} />
      </div>
      <div class="outcome-burst" aria-hidden="true" />
      <h2 class="outcome-title">{won ? (last ? 'Aventure terminée !' : level.boss ? 'Boss vaincu !' : 'Niveau gagné !') : 'Presque !'}</h2>

      {won ? (
        <div class="outcome-stars" aria-label={`${stars} étoiles`}>
          {[1, 2, 3].map((n) => (
            <span key={n} class={n <= stars ? 'on' : ''} style={{ animationDelay: `${0.3 + n * 0.38}s` }}>
              <Icon name="star-fill" />
            </span>
          ))}
        </div>
      ) : (
        <div class="outcome-miss">
          <div class="outcome-gauge">
            <span style={{ width: `${(result.questionsCorrect / level.goal) * 100}%` }} />
          </div>
          <p>
            {result.questionsCorrect} / {level.goal} bonnes réponses : encore {Math.max(1, level.goal - result.questionsCorrect)} et c’était gagné !
          </p>
        </div>
      )}

      {won && level.boss && <ZoneBadge zone={level.zone} won class="outcome-badge" />}

      <div class="outcome-hero" aria-hidden="true">
        {won && level.boss && <Guardian zoneId={ZONES[level.zone]!.id} beaten class="outcome-guardian" />}
        <Party
          class="adv-hiker"
          mood={won ? 'joy' : 'sad'}
          size={hero ? growthScale(hero.multimonId, heroStage) : undefined}
          companion={heroInfo && <MultimonAvatar multimon={heroInfo} stage={heroStage} hidden={pending && level.step === 0} />}
        />
      </div>

      <div class="outcome-stats">
        <span>
          <b>{result.questionsCorrect}</b> justes
        </span>
        <span>
          <b>{errors}</b> erreur{errors > 1 ? 's' : ''}
        </span>
        <span>
          <b>{result.maxCombo}</b> combo max
        </span>
      </div>

      {missed.length > 0 && (
        <div class="review-facts outcome-facts" aria-label="Calculs à retenir">
          {missed.map((f) => (
            <span key={`${f.a}x${f.b}`} class="review-fact">
              <b>
                {f.a} × {f.b} = {f.result}
              </b>
            </span>
          ))}
        </div>
      )}

      <div class="result-actions">
        <button type="button" class="btn-secondary btn-icon-text" onClick={won ? onRetry : onContinue}>
          {won ? (
            <>
              <Icon name="arrow-clockwise" /> Rejouer
            </>
          ) : (
            <>
              <Icon name="map-trifold" /> Carte
            </>
          )}
        </button>
        <button type="button" class="btn-primary btn-icon-text" onClick={won ? onContinue : onRetry}>
          {won ? (
            <>
              <Icon name="map-trifold" /> Continuer
            </>
          ) : (
            <>
              <Icon name="arrow-clockwise" /> Réessayer
            </>
          )}
        </button>
      </div>

      {show === 'recruit' && <RecruitOverlay multimon={zoneMm} onClose={() => setShow('done')} />}
      {show === 'evolve' && (
        <RevealOverlay
          multimon={zoneMm}
          from={level.step - 1}
          reached={level.step}
          previousBest={previousBest}
          left={null}
          endText={level.boss ? `${zoneMm.stages[11]}, forme ultime ! La zone est à toi !` : `${zoneMm.stages[level.step]} est plus fort pour la suite !`}
          onClose={() => setShow('done')}
        />
      )}
    </section>
  );
}

/** Évolution du multimon de la zone découverte avant ce niveau. */
export const bestBefore = (level: Level) => bestStage(loadCollection(), ZONES[level.zone]!.multimonId);
