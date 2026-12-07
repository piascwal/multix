import { createPortal } from 'preact/compat';
import { useEffect } from 'preact/hooks';
import { playBonusSound } from '../../game/audio';
import { ZONES } from '../../game/adventure/levels';
import { multimonById } from '../../game/multimon/roster';
import { MultimonAvatar } from '../multimon/MultimonAvatar';
import { burstFx, fxKindOf } from '../multimon/typeFx';

const BANNER_MS = 2600;

/** Entrée dans une nouvelle zone : un rideau aux couleurs de son type, son nom en grand, et l'ombre du multimon qu'on y rencontrera. */
export function ZoneBanner({ zone, onDone }: { zone: number; onDone: () => void }) {
  const z = ZONES[zone]!;
  const m = multimonById(z.multimonId)!;

  useEffect(() => {
    playBonusSound();
    const boom = setTimeout(() => burstFx(fxKindOf(m.id), window.innerWidth / 2, window.innerHeight * 0.42, 1.3), 350);
    const end = setTimeout(onDone, BANNER_MS);
    return () => {
      clearTimeout(boom);
      clearTimeout(end);
    };
  }, []);

  return createPortal(
    <div class="zone-banner" style={{ '--mm-color': m.color, '--mm-accent': m.accent }} onClick={onDone} role="status">
      <div class="zone-banner-curtain" />
      <div class="zone-banner-shadow">
        <MultimonAvatar multimon={m} stage={0} hidden />
      </div>
      <div class="zone-banner-text">
        <small>Zone {zone + 1}</small>
        <b>{z.name}</b>
      </div>
    </div>,
    document.body,
  );
}
