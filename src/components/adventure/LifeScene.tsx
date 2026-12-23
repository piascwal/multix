import { createPortal } from 'preact/compat';
import { useEffect } from 'preact/hooks';
import type { MultimonInfo } from '../../game/multimon/roster';
import { Icon, type IconName } from '../Icon';
import { MultimonAvatar } from '../multimon/MultimonAvatar';
import { zoneOf } from '../../game/adventure/levels';
import { Scene as Landscape } from '../scene/Scene';
import { growthScale } from '../../game/multimon/growth';
import { Party } from './WorldArt';
import './life.css';

/** Une petite scène de vie : ce que fait le compagnon, l'objet qui l'accompagne, et la phrase. */
interface Scene {
  id: string;
  icon: IconName;
  /** Petits éléments qui s'envolent autour (sinon un caractère dessiné par la feuille de style). */
  fx?: IconName;
  text: (name: string) => string;
}

export const SCENES: readonly Scene[] = [
  { id: 'gouter', icon: 'cookie', text: (n) => `${n} a un petit creux : pause goûter !` },
  { id: 'sieste', icon: 'moon-stars', text: (n) => `${n} fait une petite sieste…` },
  { id: 'danse', icon: 'music-notes', text: (n) => `${n} danse de joie !` },
  { id: 'papillon', icon: 'butterfly', text: (n) => `${n} court après un papillon` },
  { id: 'ballon', icon: 'soccer-ball', text: (n) => `${n} joue au ballon` },
  { id: 'calin', icon: 'heart', fx: 'heart', text: (n) => `${n} te fait un câlin` },
  { id: 'fleur', icon: 'flower-tulip', text: (n) => `${n} a trouvé une fleur pour toi` },
  { id: 'feu', icon: 'campfire', text: (n) => `${n} se réchauffe au coin du feu` },
  { id: 'voeu', icon: 'shooting-star', text: (n) => `${n} fait un vœu sous une étoile filante` },
];

/** Scène jouée en arrivant sur ce niveau : elles tournent, sans revenir deux fois de suite. */
export const sceneFor = (level: number): Scene => SCENES[(level * 4) % SCENES.length]!;

/** Durée d'une scène avant qu'elle se ferme seule (un appui la passe). */
const SCENE_MS = 3800;

interface LifeSceneProps {
  scene: Scene;
  /** Le compagnon et son évolution (null : le joueur est encore seul). */
  multimon: MultimonInfo | null;
  stage: number;
  /** Texte à la place de celui de la scène (départ de l'aventure). */
  text?: string;
  onDone: () => void;
}

/**
 * Petite scène de vie entre deux niveaux, comme une vignette de bande dessinée en bas de l'écran : le
 * compagnon mange, dort, danse, joue… avec son objet animé et une phrase. Elle se ferme seule.
 */
export function LifeScene({ scene, multimon, stage, text, onDone }: LifeSceneProps) {
  useEffect(() => {
    const timer = setTimeout(onDone, SCENE_MS);
    return () => clearTimeout(timer);
  }, []);

  const name = multimon ? multimon.stages[stage]! : 'Toi';
  const style = { '--mm-color': multimon?.color ?? '#00f0ff', '--mm-accent': multimon?.accent ?? '#b967ff' };

  return createPortal(
    <div class={`life life-${scene.id}`} style={style} onClick={onDone} role="status">
      <div class="life-panel">
        <Landscape zone={multimon ? zoneOf(multimon.id) : 'prairie'} height={250} horizon={0.7} />
        <div class="life-actor">
          <Party class="life-hiker" size={multimon ? growthScale(multimon.id, stage) : undefined} companion={multimon && <MultimonAvatar multimon={multimon} stage={stage} />} />
        </div>
        <div class="life-prop">
          <Icon name={scene.icon} />
        </div>
        <div class="life-fx" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span key={i}>{scene.fx && <Icon name={scene.fx} />}</span>
          ))}
        </div>
        <div class="life-text">{text ?? scene.text(name)}</div>
      </div>
    </div>,
    document.body,
  );
}
