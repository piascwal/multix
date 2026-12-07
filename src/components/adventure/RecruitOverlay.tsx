import { createPortal } from 'preact/compat';
import { useEffect, useRef, useState } from 'preact/hooks';
import { playChargeSound, playEvolveSound } from '../../game/audio';
import type { MultimonInfo } from '../../game/multimon/roster';
import { MultimonAvatar } from '../multimon/MultimonAvatar';
import { burstFx, convergeFx, fxKindOf } from '../multimon/typeFx';
import { Egg, eggImage } from './WorldArt';
import '../multimon/reveal.css';

type Phase = 'shadow' | 'charge' | 'burst';

/**
 * Rencontre d'un multimon dans l'aventure : sa silhouette tremble, l'énergie de son type converge, puis
 * flash et explosion de particules : il apparaît en couleurs et rejoint l'équipe.
 */
export function RecruitOverlay({ multimon, onClose }: { multimon: MultimonInfo; onClose: () => void }) {
  const [phase, setPhase] = useState<Phase>('shadow');
  const centerRef = useRef<HTMLDivElement>(null);
  const kind = fxKindOf(multimon.id);
  const hasEgg = eggImage('whole') !== undefined;

  useEffect(() => {
    const box = centerRef.current?.getBoundingClientRect();
    const [x, y] = box ? [box.left + box.width / 2, box.top + box.height / 2] : [innerWidth / 2, innerHeight / 2];
    const charge = setTimeout(() => {
      playChargeSound();
      convergeFx(kind, x, y);
      setPhase('charge');
    }, 1300);
    const burst = setTimeout(() => {
      playEvolveSound(4);
      burstFx(kind, x, y, 1.5);
      setPhase('burst');
    }, 2400);
    return () => {
      clearTimeout(charge);
      clearTimeout(burst);
    };
  }, []);

  return createPortal(
    <div class={`mm-ov fx-${kind} ph-${phase}`} style={{ '--mm-color': multimon.color, '--mm-accent': multimon.accent, '--power': '0.4' }} role="dialog" aria-label="Nouveau multimon">
      <div class="mm-ov-bg" />
      <div class="mm-ov-rays" />
      {phase === 'burst' && (
        <div class="mm-ov-boom">
          <div class="mm-ov-flash" />
          <div class="mm-ov-ring" />
          <div class="mm-ov-ring r2" />
        </div>
      )}
      <div class="mm-ov-counter">{phase === 'burst' ? 'Nouveau multimon' : 'Qui est-ce ?'}</div>
      <div class="mm-ov-stage" ref={centerRef}>
        {phase === 'charge' && <div class="mm-ov-charge" />}
        {hasEgg && phase === 'burst' && <Egg state="open" class="recruit-shell" />}
        <div key={phase === 'burst' ? 'b' : 's'} class={`mm-ov-avatar${phase === 'charge' ? ' charging' : phase === 'burst' ? ' born' : ' recruit-shadow'}`}>
          {hasEgg && phase !== 'burst' ? (
            <Egg state={phase === 'charge' ? 'cracked' : 'whole'} />
          ) : (
            <MultimonAvatar multimon={multimon} stage={0} hidden={phase !== 'burst'} />
          )}
        </div>
      </div>
      <div key={phase} class={`mm-ov-name${phase === 'burst' ? ' slam' : ''}`}>{phase === 'burst' ? multimon.name : '???'}</div>
      {phase === 'burst' ? (
        <div class="mm-ov-end">
          <p>{multimon.name} rejoint ton équipe !</p>
          <button type="button" class="btn-start" onClick={onClose}>
            Continuer
          </button>
        </div>
      ) : (
        <button type="button" class="mm-ov-skip" onClick={() => setPhase('burst')}>
          Passer
        </button>
      )}
    </div>,
    document.body,
  );
}
