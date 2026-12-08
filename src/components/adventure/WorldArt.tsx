import type { ComponentChildren } from "preact";
import {
  EGG,
  badgeImage,
  GUARDIAN,
  TRAINER,
  guardianId,
  worldImage,
} from "../../game/adventure/worldImages";
import { Icon } from "../Icon";

type Mood = keyof typeof TRAINER;

/** Le dresseur (le joueur) : son image de la banque, sinon l'icône du randonneur. */
export function Trainer({
  mood = "idle",
  class: cls = "",
}: {
  mood?: Mood;
  class?: string;
}) {
  const src = worldImage("dresseur", TRAINER[mood]);
  return src ? (
    <img
      class={`world-art trainer ${cls}`}
      src={src}
      alt=""
      draggable={false}
    />
  ) : (
    <Icon name="person-simple-hike" class={cls} />
  );
}

/** Le gardien d'une zone (boss) : son image, sinon la tour. */
export function Guardian({
  zoneId,
  beaten = false,
  class: cls = "",
}: {
  zoneId: string;
  beaten?: boolean;
  class?: string;
}) {
  const src = worldImage(
    guardianId(zoneId),
    beaten ? GUARDIAN.beaten : GUARDIAN.challenge,
  );
  return src ? (
    <img
      class={`world-art guardian ${cls}`}
      src={src}
      alt=""
      draggable={false}
    />
  ) : (
    <Icon name="castle-turret" class={cls} />
  );
}

/** URL de l'œuf de rencontre dans l'état demandé, ou undefined sans image. */
export const eggImage = (state: keyof typeof EGG) =>
  worldImage("oeuf", EGG[state]);

/** L'œuf de rencontre, teinté aux couleurs du type (--mm-color) par un calque masqué sur sa forme. */
export function Egg({
  state = "whole",
  class: cls = "",
}: {
  state?: keyof typeof EGG;
  class?: string;
}) {
  const src = eggImage(state);
  if (!src) return null;
  return (
    <span class={`world-egg ${cls}`} style={{ "--egg": `url(${src})` }}>
      <img src={src} alt="" draggable={false} />
      <span class="world-egg-tint" />
    </span>
  );
}

/**
 * Le dresseur et son compagnon côte à côte, posés sur le même sol. `size` est la taille du compagnon par
 * rapport au dresseur (voir growthScale) : un bébé lui arrive aux genoux, une forme ultime le dépasse. Le
 * plus grand des deux occupe toute la hauteur. Sans image du dresseur, seul le compagnon s'affiche, ou le
 * randonneur quand on est encore seul.
 */
export function Party({
  companion,
  size,
  mood = 'idle',
  class: cls = '',
}: {
  companion?: ComponentChildren;
  size?: number | undefined;
  mood?: Mood;
  class?: string;
}) {
  const hasTrainer = worldImage('dresseur') !== undefined;
  if (!hasTrainer) return <>{companion ?? <Icon name="person-simple-hike" class={cls} />}</>;
  const scale = size ?? 0.5;
  const tallest = Math.max(1, scale);
  const style = { '--th': `${100 / tallest}%`, '--bh': `${(100 * scale) / tallest}%` };
  return (
    <span class={`world-party${companion ? ' with-buddy' : ''} mood-${mood}`} style={companion ? style : undefined}>
      <Trainer mood={mood} />
      {companion && <span class="world-buddy">{companion}</span>}
    </span>
  );
}

/** Badge d'une zone : gagné en couleurs, sinon en ombre. Rien sans image. */
export function ZoneBadge({ zone, won, class: cls = '' }: { zone: number; won: boolean; class?: string }) {
  const src = badgeImage(zone);
  if (!src) return null;
  return <img class={`world-badge${won ? ' won' : ''} ${cls}`} src={src} alt="" draggable={false} />;
}
