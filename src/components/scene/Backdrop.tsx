import { Scene } from './Scene';

/** Décor plein écran, derrière tout l'écran en cours. */
export function Backdrop({ zone, height = 720, horizon = 0.5 }: { zone: string; height?: number; horizon?: number }) {
  return (
    <div class="full-scene">
      <Scene zone={zone} height={height} horizon={horizon} />
    </div>
  );
}
