import { INK, PALETTES } from './palettes';
import { Prop, Puff } from './props';

/** Éléments posés de part et d'autre du chemin, du plus gros au plus petit. */
const DECOR: Record<string, readonly string[]> = {
  prairie: ['tree', 'flowers', 'tree', 'bush', 'tree', 'flowers'],
  lagon: ['island', 'coral', 'island', 'coral'],
  volcan: ['volcano', 'lava', 'lavarock', 'lava'],
  orage: ['mesa', 'amethyst', 'storm', 'amethyst'],
  glacier: ['pine', 'snowpeak', 'pine', 'ice'],
  cosmos: ['isle', 'planet', 'stardust', 'isle', 'stardust'],
};
const SIZE: Record<string, number> = { tree: 0.86, flowers: 0.75, bush: 0.8, island: 0.92, coral: 0.8, volcano: 0.86, lava: 0.85, lavarock: 0.75, mesa: 0.86, amethyst: 0.6, storm: 0.8, pine: 0.9, snowpeak: 0.86, ice: 0.62, isle: 0.8, planet: 0.85, stardust: 0.62 };

/** Terrasse du terrain : une vague sur toute la largeur, plus claire sur sa crête. */
const wave = (y: number, w: number, k: number) => `M0,${y} Q${w * 0.25},${y - 26 * k} ${w * 0.5},${y} T${w},${y}`;

interface MapZoneProps {
  zone: string;
  width: number;
  height: number;
  /** Position du chemin (en px) à chaque niveau, pour poser le décor du côté libre. */
  path: readonly { x: number; y: number }[];
}

/** Terrain d'une zone de la carte, vu d'en haut : terrasses en trois tons et décor le long du chemin. */
export function MapZone({ zone, width: w, height: h, path }: MapZoneProps) {
  const p = PALETTES[zone] ?? PALETTES.prairie!;
  const decor = DECOR[zone] ?? DECOR.prairie!;
  const steps = Math.ceil(h / 190);
  const props = path.flatMap((pt, i) => {
    const left = pt.x > w / 2;
    const near = decor[i % decor.length]!;
    const far = decor[(i * 2 + 1) % decor.length]!;
    const gapRight = w - pt.x;
    const list = [{ name: near, x: left ? w * 0.1 : w * 0.9, y: pt.y + 34, s: SIZE[near] ?? 0.8, flip: !left }];
    // l'autre côté ne reçoit un petit élément que s'il reste de la place
    if ((left ? gapRight : pt.x) > w * 0.3) list.push({ name: far, x: left ? w * 0.95 : w * 0.05, y: pt.y - 14, s: (SIZE[far] ?? 0.8) * 0.72, flip: left });
    return list;
  });
  return (
    <svg class="map-zone" viewBox={`0 -60 ${w} ${h + 60}`} width={w} height={h + 60} aria-hidden="true">
      <path d={`M-10,${h + 10} L-10,2 L0,0 Q${w * 0.25},-26 ${w * 0.5},0 T${w},0 L${w + 10},-2 L${w + 10},${h + 10}Z`} fill={p.ground} stroke={INK} stroke-width="5" />
      {Array.from({ length: steps }, (_, i) => {
        const y = 18 + i * 190;
        const k = i % 2 ? -1 : 1;
        return (
          <g key={i}>
            {i > 0 && <path d={`${wave(y - 10, w, k)} L${w},${y + 34} Q${w * 0.75},${y + 56 * k} ${w * 0.5},${y + 34} T0,${y + 34}Z`} fill={p.shade} opacity=".55" />}
            <path d={`${wave(y, w, k)}`} transform={`translate(0,${i ? 26 : -8})`} fill="none" stroke={p.light} stroke-width="11" />
          </g>
        );
      })}
      <g stroke={p.light} stroke-width="5" stroke-linecap="round" fill="none" opacity=".8">
        {path.map((pt, i) => <path key={i} d={`M${(w * (0.3 + ((i * 37) % 45) / 100)).toFixed(0)},${pt.y + 62} q8,-9 16,0 t16,0`} />)}
      </g>
      {props.sort((a, b) => a.y - b.y).map((q, i) => <Prop key={i} {...q} />)}
    </svg>
  );
}

/** Banc de nuages qui cache la première zone pas encore ouverte. */
export function Mist({ width: w }: { width: number }) {
  const R = [30, 46, 34, 52, 28, 44, 36, 50, 32];
  const row = (y: number, k: number, off: number) => R.map((_, i) => { const r = R[(i * 2 + off) % R.length]! * k; return [(i * w) / 7.4 - 8, y - r * 0.35 + (off % 3) * 4, r] as const; });
  return (
    <svg class="map-mist" viewBox={`0 0 ${w} 210`} width={w} height="210" aria-hidden="true">
      <Puff tones={['#c9c4ee', '#c9c4ee', '#a59dd8']} circles={row(74, 1, 0)} />
      <rect y="74" width={w} height="44" fill="#a59dd8" />
      <Puff tones={['#e2defc', '#e2defc', '#bdb5ea']} circles={row(118, 0.95, 3)} />
      <rect y="118" width={w} height="44" fill="#bdb5ea" />
      <Puff tones={['#ffffff', '#ffffff', '#d6d0f6']} circles={row(162, 0.9, 7)} />
    </svg>
  );
}
