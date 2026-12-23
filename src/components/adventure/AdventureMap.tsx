import { useEffect, useRef, useState } from 'preact/hooks';
import { LEVELS, ZONES, companionFor, currentLevel, totalStars, zoneCleared } from '../../game/adventure/levels';
import { multimonById } from '../../game/multimon/roster';
import type { AnswerMode } from '../../game/types';
import { Icon } from '../Icon';
import { MultimonAvatar } from '../multimon/MultimonAvatar';
import { MAP_HEIGHT, nodePosition, pathThrough, range, tokenSide, zoneBand } from './mapLayout';
import { ZoneBanner } from './ZoneBanner';
import { LifeScene, SCENES, sceneFor } from './LifeScene';
import { growthScale } from '../../game/multimon/growth';
import { Guardian, Party, ZoneBadge } from './WorldArt';
import { MapZone, Mist } from '../scene/MapZone';
import './adventure.css';

/** Retour sur la carte après un niveau gagné : ce qui doit s'animer. */
export interface Celebration {
  /** Niveau gagné et étoiles qu'il vient de recevoir. */
  level: number;
  stars: number;
  /** Premier niveau gagné de ce niveau (le chemin avance vers le suivant). */
  advance: boolean;
}

interface AdventureMapProps {
  stars: readonly number[];
  answerMode: AnswerMode;
  celebration: Celebration | null;
  onAnswerModeChange: (mode: AnswerMode) => void;
  onPick: (level: number) => void;
  onBack: () => void;
}

/** Durées (ms) de l'animation de retour : étoiles, tracé du chemin, marche du compagnon. */
const STARS_MS = 900;
/** Le départ de l'aventure ne se raconte qu'une fois par visite. */
let startTold = false;
const WALK_MS = 1300;

/**
 * Carte de l'aventure : six zones empilées, un chemin qui monte de niveau en niveau, et le compagnon qui
 * attend sur le prochain niveau à jouer. Après une victoire, les étoiles tombent sur le niveau gagné, le
 * chemin se trace jusqu'au suivant, le compagnon y marche en sautillant, et l'entrée dans une nouvelle zone
 * s'annonce en grand.
 */
export function AdventureMap({ stars, answerMode, celebration, onAnswerModeChange, onPick, onBack }: AdventureMapProps) {
  const current = currentLevel(stars);
  const advancing = celebration?.advance ?? false;
  // pendant l'animation, le compagnon part du niveau gagné
  const [tokenAt, setTokenAt] = useState(advancing ? celebration!.level : Math.min(current, LEVELS.length - 1));
  const [walking, setWalking] = useState(false);
  const [banner, setBanner] = useState<number | null>(null);
  const [scene, setScene] = useState<'start' | 'life' | null>(() => {
    if (stars.some((n) => n > 0) || startTold) return null;
    startTold = true;
    return 'start';
  });
  const tokenRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(360);

  useEffect(() => {
    const el = worldRef.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth || 360);
    measure();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    observer?.observe(el);
    return () => observer?.disconnect();
  }, []);

  const companion = companionFor(stars, LEVELS[Math.min(current, LEVELS.length - 1)]!);
  const companionInfo = companion ? multimonById(companion.multimonId) : undefined;

  useEffect(() => {
    // après le retour en haut de page que fait l'application à chaque changement d'écran
    const focus = setTimeout(() => tokenRef.current?.scrollIntoView({ block: 'center' }), 30);
    if (!advancing || current >= LEVELS.length) return () => clearTimeout(focus);
    const walk = setTimeout(() => {
      setWalking(true);
      setTokenAt(current);
      tokenRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, STARS_MS);
    const arrive = setTimeout(() => {
      setWalking(false);
      // nouvelle zone : le rideau d'entrée ; sinon, une petite scène de vie du compagnon
      if (LEVELS[current]!.zone !== LEVELS[celebration!.level]!.zone) setBanner(LEVELS[current]!.zone);
      else setScene('life');
    }, STARS_MS + WALK_MS);
    return () => {
      clearTimeout(focus);
      clearTimeout(walk);
      clearTimeout(arrive);
    };
  }, []);

  const firstClosed = ZONES.findIndex((_, z) => LEVELS.findIndex((l) => l.zone === z) > current);
  const pos = nodePosition(tokenAt);
  const reached = Math.min(current, LEVELS.length - 1);
  const drawnTo = advancing ? celebration!.level : reached;

  return (
    <section class="screen active adv-map">
      <header class="adv-bar">
        <button type="button" class="adv-bar-btn" onClick={onBack} aria-label="Retour">
          <Icon name="caret-left" />
        </button>
        <span class="adv-bar-title">Aventure</span>
        <span class="adv-bar-stars">
          <Icon name="star" /> {totalStars(stars)}
        </span>
        <button
          type="button"
          class="adv-bar-btn adv-answer"
          onClick={() => onAnswerModeChange(answerMode === 'keyboard' ? 'qcm' : 'keyboard')}
          aria-label={answerMode === 'keyboard' ? 'Réponse au clavier' : 'Réponse en QCM'}
        >
          <Icon name={answerMode === 'keyboard' ? 'keyboard' : 'list-checks'} />
        </button>
      </header>

      <div class="adv-world" ref={worldRef} style={{ height: `${MAP_HEIGHT}px` }}>
        {ZONES.map((zone, z) => {
          const m = multimonById(zone.multimonId)!;
          const band = zoneBand(z);
          const open = LEVELS.findIndex((l) => l.zone === z) <= current;
          return (
            <div
              key={zone.id}
              class={`adv-zone zone-${zone.id}${open ? '' : ' closed'}`}
              style={{ top: `${band.top}px`, height: `${band.height}px`, '--mm-color': m.color, '--mm-accent': m.accent, zIndex: ZONES.length - z }}
            >
              <MapZone
                zone={zone.id}
                width={width}
                height={band.height}
                path={LEVELS.filter((l) => l.zone === z).map((l) => ({ x: (nodePosition(l.index).x * width) / 100, y: nodePosition(l.index).y - band.top }))}
              />
              <div class="adv-zone-name">
                <small>Zone {z + 1}</small>
                {open ? zone.name : '???'}
              </div>
              {zoneCleared(stars, z) && <ZoneBadge zone={z} won class="adv-zone-badge" />}
            </div>
          );
        })}

        {firstClosed > 0 && (
          <div class="adv-mist" style={{ top: `${zoneBand(firstClosed).top + zoneBand(firstClosed).height - 185}px` }}>
            <Mist width={width} />
          </div>
        )}

        <svg class="adv-path" viewBox={`0 0 ${width} ${MAP_HEIGHT}`} aria-hidden="true">
          <path class="adv-path-edge" d={pathThrough(range(0, LEVELS.length - 1), width)} />
          <path class="adv-path-base" d={pathThrough(range(0, LEVELS.length - 1), width)} />
          <path class="adv-path-done" d={pathThrough(range(0, drawnTo), width)} />
          <path class="adv-path-steps" d={pathThrough(range(0, LEVELS.length - 1), width)} />
          {advancing && current < LEVELS.length && <path class="adv-path-draw" d={pathThrough([celebration!.level, current], width)} pathLength={1} />}
        </svg>

        {LEVELS.map((level) => {
          const p = nodePosition(level.index);
          const got = stars[level.index] ?? 0;
          const fresh = celebration?.level === level.index;
          const unlocking = advancing && level.index === current;
          const locked = level.index > current;
          const zoneMm = multimonById(ZONES[level.zone]!.multimonId)!;
          const cls = [
            'adv-node',
            level.boss ? 'boss' : '',
            got ? 'won' : '',
            level.index === current ? 'current' : '',
            locked ? 'locked' : '',
            unlocking ? 'unlocking' : '',
          ].join(' ');
          return (
            <button
              key={level.index}
              type="button"
              class={cls}
              style={{ left: `${p.x}%`, top: `${p.y}px`, '--mm-color': zoneMm.color }}
              disabled={locked}
              onClick={() => onPick(level.index)}
              aria-label={`Niveau ${level.index + 1}${locked ? ', verrouillé' : ''}`}
            >
              <span class="adv-node-disc">
                {locked ? <Icon name="lock-simple" /> : level.boss ? <Guardian zoneId={ZONES[level.zone]!.id} /> : level.index + 1}
              </span>
              {got > 0 && (
                <span class={`adv-node-stars${fresh ? ' fresh' : ''}`}>
                  {[1, 2, 3].map((n) => (
                    <span key={n} class={n <= got ? 'on' : ''} style={{ animationDelay: `${n * 0.18}s` }}>
                      <Icon name="star-fill" />
                    </span>
                  ))}
                </span>
              )}
            </button>
          );
        })}

        <div
          ref={tokenRef}
          class={`adv-token side-${tokenSide(tokenAt)}${walking ? ' walking' : ''}`}
          style={{ left: `${pos.x}%`, top: `${pos.y}px`, '--mm-color': companionInfo?.color ?? 'var(--cyan)' }}
          aria-hidden="true"
        >
          <Party class="adv-hiker" size={companion ? growthScale(companion.multimonId, companion.stage) : undefined} companion={companionInfo && <MultimonAvatar multimon={companionInfo} stage={companion!.stage} />} />
        </div>
      </div>

      {banner !== null && <ZoneBanner zone={banner} onDone={() => setBanner(null)} />}
      {scene === 'life' && (
        <LifeScene scene={sceneFor(current)} multimon={companionInfo ?? null} stage={companion?.stage ?? 0} onDone={() => setScene(null)} />
      )}
      {scene === 'start' && (
        <LifeScene
          scene={SCENES[3]!}
          multimon={null}
          stage={0}
          text="Ton aventure commence ! Des multimon se cachent dans chaque zone."
          onDone={() => setScene(null)}
        />
      )}
    </section>
  );
}
