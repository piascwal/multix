import { useEffect, useState } from 'preact/hooks';
import { LEVELS_PER_ZONE, companionFor, ZONES, type Level } from '../../game/adventure/levels';
import { multimonById } from '../../game/multimon/roster';
import { playCorrectSound } from '../../game/audio';
import { Icon } from '../Icon';
import { MultimonAvatar } from '../multimon/MultimonAvatar';
import { growthScale } from '../../game/multimon/growth';
import { Egg, Guardian, Party, eggImage } from './WorldArt';
import { Scene } from '../scene/Scene';
import { ALL_TABLES } from '../../game/tables';

interface LevelIntroProps {
  level: Level;
  stars: readonly number[];
  onPlay: () => void;
  onClose: () => void;
}

const tablesText = (tables: readonly number[]) =>
  tables.length >= ALL_TABLES.length ? 'Toutes les tables' : `Table${tables.length > 1 ? 's' : ''} de ${tables.join(', ')}`;

/**
 * Présentation d'un niveau, par-dessus la carte : la zone, l'adversaire ou le multimon sauvage à
 * rencontrer, les tables et l'objectif. « Go » lance un compte à rebours 3, 2, 1 avant la partie.
 */
export function LevelIntro({ level, stars, onPlay, onClose }: LevelIntroProps) {
  const [count, setCount] = useState<number | null>(null);
  const zone = ZONES[level.zone]!;
  const wild = multimonById(zone.multimonId)!;
  const companion = companionFor(stars, level);
  const buddy = companion ? multimonById(companion.multimonId) : undefined;
  const encounter = level.step === 0 && !(stars[level.index]! > 0);
  const best = stars[level.index] ?? 0;

  useEffect(() => {
    if (count === null) return;
    if (count === 0) return onPlay();
    playCorrectSound(count === 1 ? 10 : 1);
    const timer = setTimeout(() => setCount(count - 1), 700);
    return () => clearTimeout(timer);
  }, [count]);

  return (
    <div class="level-intro" style={{ '--mm-color': wild.color, '--mm-accent': wild.accent }}>
      <div class="level-intro-backdrop" onClick={count === null ? onClose : undefined} />
      {count !== null ? (
        <div key={count} class="level-count">
          {count}
        </div>
      ) : (
        <div class={`level-card${level.boss ? ' boss' : ''}`} role="dialog" aria-label={`Niveau ${level.index + 1}`}>
          <div class="level-card-head">
            <small>
              {zone.name} · {level.step + 1}/{LEVELS_PER_ZONE}
            </small>
            <b>{level.boss ? 'Boss de la zone' : `Niveau ${level.index + 1}`}</b>
          </div>

          <div class="level-vs">
            <Scene zone={zone.id} height={250} horizon={0.7} />
            <div class="level-vs-side">
              <Party class="level-hiker" size={companion ? growthScale(companion.multimonId, companion.stage) : undefined} companion={buddy && <MultimonAvatar multimon={buddy} stage={companion!.stage} />} />
            </div>
            {(encounter || level.boss) && (
              <>
                <span class="level-vs-mark">{encounter ? '?' : 'VS'}</span>
                <div class={`level-vs-side foe${encounter ? ' wild' : ''}`}>
                  {encounter ? (
                    eggImage('whole') ? <Egg /> : <MultimonAvatar multimon={wild} stage={0} hidden />
                  ) : (
                    <Guardian zoneId={zone.id} class="level-boss-icon" />
                  )}
                </div>
              </>
            )}
          </div>
          {encounter && <div class="level-wild">Un multimon sauvage se cache ici…</div>}

          <div class="level-goal">
            <span>
              <Icon name="squares-four" /> {tablesText(level.tables)}
            </span>
            <span>
              <Icon name="target" /> {level.goal} bonnes réponses avant la fin du chrono
            </span>
          </div>

          {best > 0 && (
            <div class="level-best" aria-label={`Record : ${best} étoiles`}>
              {[1, 2, 3].map((n) => (
                <span key={n} class={n <= best ? 'on' : ''}>
                  <Icon name="star-fill" />
                </span>
              ))}
            </div>
          )}

          <button type="button" class="btn-start" onClick={() => setCount(3)}>
            <Icon name="play" /> Go !
          </button>
        </div>
      )}
    </div>
  );
}
