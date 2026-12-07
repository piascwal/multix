import { createPortal } from 'preact/compat';
import { useEffect, useRef, useState } from 'preact/hooks';
import { playChargeSound, playEvolveSound, playRecordFanfare } from '../../game/audio';
import type { MultimonInfo } from '../../game/multimon/roster';
import { MultimonAvatar } from './MultimonAvatar';
import { burstFx, convergeFx, fxKindOf } from './typeFx';

interface RevealOverlayProps {
  multimon: MultimonInfo;
  reached: number;
  previousBest: number;
  /** Évolution de départ (0 : il repart de sa forme bébé). */
  from?: number;
  /** Points avant l'évolution suivante (null : forme ultime). */
  left: number | null;
  /** Phrase de fin à la place de « prochaine évolution dans… » (aventure). */
  endText?: string;
  onFinalForm?: (() => void) | undefined;
  onClose: () => void;
}

/** Durées (ms) : présentation de la forme bébé, charge d'énergie, puis forme nouvelle à l'écran. */
const INTRO_MS = 1200;
const CHARGE_MS = 1000;
const SHOW_MS = 1100;

type Phase = 'intro' | 'charge' | 'burst' | 'done';

/**
 * Spectacle plein écran de fin de partie : le multimon repart de sa forme bébé ; avant chaque évolution,
 * l'énergie de son type converge vers lui et il tremble de plus en plus ; puis flash, onde de choc, explosion
 * de particules de son type, et sa nouvelle forme apparaît en grand avec son nom. Le joueur ne sait pas où ça
 * s'arrêtera.
 */
export function RevealOverlay({ multimon, reached, previousBest, from = 0, left, endText, onFinalForm, onClose }: RevealOverlayProps) {
  const [stage, setStage] = useState(from);
  const [phase, setPhase] = useState<Phase>('intro');
  const centerRef = useRef<HTMLDivElement>(null);
  const kind = fxKindOf(multimon.id);
  const last = multimon.stages.length - 1;

  function center(): [number, number] {
    const box = centerRef.current?.getBoundingClientRect();
    return box ? [box.left + box.width / 2, box.top + box.height / 2] : [window.innerWidth / 2, window.innerHeight / 2];
  }

  useEffect(() => {
    if (phase === 'done') return;
    if (phase === 'intro' || phase === 'burst') {
      const timer = setTimeout(
        () => {
          if (stage >= reached) return setPhase('done');
          playChargeSound();
          convergeFx(kind, ...center());
          setPhase('charge');
        },
        phase === 'intro' ? INTRO_MS : SHOW_MS,
      );
      return () => clearTimeout(timer);
    }
    const timer = setTimeout(() => {
      const next = stage + 1;
      playEvolveSound(next);
      burstFx(kind, ...center(), 1 + next / 8);
      setStage(next);
      setPhase('burst');
    }, CHARGE_MS);
    return () => clearTimeout(timer);
  }, [phase, stage]);

  useEffect(() => {
    if (phase === 'done' && reached >= last) {
      playRecordFanfare();
      onFinalForm?.();
    }
  }, [phase]);

  function skip(): void {
    setStage(reached);
    setPhase('done');
  }

  const isNew = stage > previousBest && stage > 0;
  const power = stage / Math.max(1, last);
  const style = {
    '--mm-color': multimon.color,
    '--mm-accent': multimon.accent,
    '--power': String(power),
  };

  return createPortal(
    <div class={`mm-ov fx-${kind} ph-${phase}`} style={style} role="dialog" aria-label="Évolution de ton multimon">
      <div class="mm-ov-bg" />
      <div class="mm-ov-rays" />
      {phase === 'burst' && (
        <div key={`b${stage}`} class="mm-ov-boom">
          <div class="mm-ov-flash" />
          <div class="mm-ov-ring" />
          <div class="mm-ov-ring r2" />
        </div>
      )}

      <div class="mm-ov-counter">
        Évolution <b>{stage + 1}</b> / {multimon.stages.length}
      </div>

      <div class="mm-ov-stage" ref={centerRef}>
        {phase === 'charge' && <div class="mm-ov-charge" />}
        <div key={`a${stage}`} class={`mm-ov-avatar${phase === 'charge' ? ' charging' : stage > from ? ' born' : ''}`}>
          <MultimonAvatar multimon={multimon} stage={stage} />
        </div>
      </div>

      <div key={`n${stage}`} class={`mm-ov-name${stage > from ? ' slam' : ''}`}>
        {stage === from ? `Ton ${multimon.stages[stage]}…` : multimon.stages[stage]}
        {isNew && <span class="mm-new">NOUVEAU</span>}
      </div>

      <div class="mm-pips mm-ov-pips">
        {multimon.stages.map((name, i) => (
          <span key={name} class={`mm-pip${i <= stage ? ' on' : ''}${i === stage ? ' current' : ''}${i > previousBest && i <= stage && i > 0 ? ' new' : ''}`} />
        ))}
      </div>

      {phase === 'done' ? (
        <div class="mm-ov-end">
          <p>{endText ?? (left === null ? 'Forme ultime atteinte ! Tu es une légende !' : `Prochaine évolution dans ${left} pts…`)}</p>
          <button type="button" class="btn-start" onClick={onClose}>
            Continuer
          </button>
        </div>
      ) : (
        <button type="button" class="mm-ov-skip" onClick={skip}>
          Passer
        </button>
      )}
    </div>,
    document.body,
  );
}
