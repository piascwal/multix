import { growthScale } from '../../game/multimon/growth';
import type { MultimonInfo } from '../../game/multimon/roster';
import { MultimonAvatar } from '../multimon/MultimonAvatar';
import { Party } from './WorldArt';

/** Le dresseur et son compagnon à une évolution donnée (ou le dresseur seul). */
export function Team({ multimon, stage = 0 }: { multimon?: MultimonInfo | undefined; stage?: number | undefined }) {
  return (
    <Party
      size={multimon ? growthScale(multimon.id, stage) : undefined}
      companion={multimon && <MultimonAvatar multimon={multimon} stage={stage} />}
    />
  );
}
