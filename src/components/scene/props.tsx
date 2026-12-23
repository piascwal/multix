import type { ComponentChildren } from 'preact';
import { INK } from './palettes';

// Éléments de décor dessinés en SVG. Chacun est posé sur (0, 0), son point de contact avec le sol, et mesure
// environ 100 unités de haut.

type Tones = readonly [light: string, full: string, shade: string];
type Circle = readonly [x: number, y: number, r: number];

/** Forme ronde (feuillage, nuage, fumée) : contour commun à tous les cercles, puis ombre, plein et reflet. */
export function Puff({ circles, tones, stroke = 4 }: { circles: readonly Circle[]; tones: Tones; stroke?: number }) {
  const [light, full, shade] = tones;
  const all = (k: number, dx: number, dy: number) => circles.map(([x, y, r]) => <circle key={`${x},${y}`} cx={x + r * dx} cy={y + r * dy} r={r * k} />);
  return (
    <g>
      <g stroke={INK} stroke-width={stroke * 2}>{all(1, 0, 0)}</g>
      <g fill={shade}>{all(1, 0, 0)}</g>
      <g fill={full}>{all(0.86, -0.08, -0.13)}</g>
      <g fill={light}>{circles.map(([x, y, r]) => <ellipse key={`${x},${y}`} cx={x - r * 0.36} cy={y - r * 0.52} rx={r * 0.26} ry={r * 0.15} transform={`rotate(-28 ${x - r * 0.36} ${y - r * 0.52})`} />)}</g>
    </g>
  );
}

const Shape = ({ d, fill }: { d: string; fill: string }) => <path d={d} fill={fill} stroke={INK} stroke-width="4" stroke-linejoin="round" />;
const Shadow = ({ w = 34 }: { w?: number }) => <ellipse cx="4" cy="1" rx={w} ry={w * 0.22} fill={INK} opacity=".22" />;

const Tree = () => (
  <g>
    <Shadow />
    <Shape d="M-8,0 L-5,-40 L6,-40 L10,0 Q1,5 -8,0Z" fill="#a9653a" />
    <Puff tones={['#c5f27c', '#69cb4c', '#3c9a48']} circles={[[-20, -52, 20], [20, -50, 19], [0, -74, 24]]} />
  </g>
);

const Bush = () => (
  <g>
    <Puff tones={['#c5f27c', '#69cb4c', '#3c9a48']} circles={[[-22, -14, 15], [20, -13, 14], [0, -22, 19]]} />
    {[[-14, -20], [6, -30], [18, -12]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4.5" fill="#ff8fc8" stroke={INK} stroke-width="2.5" />)}
  </g>
);

const Flowers = () => (
  <g>
    {([[-16, -26, '#ffffff'], [4, -38, '#ff8fc8'], [20, -22, '#ffd23f']] as const).map(([x, y, c]) => (
      <g key={x}>
        <path d={`M${x / 2},0 Q${x},${y / 2} ${x},${y}`} stroke={INK} stroke-width="7" fill="none" stroke-linecap="round" />
        <path d={`M${x / 2},0 Q${x},${y / 2} ${x},${y}`} stroke="#4fb84a" stroke-width="3.5" fill="none" stroke-linecap="round" />
        <g stroke={INK} stroke-width="5">{petals(x, y)}</g>
        <g fill={c}>{petals(x, y)}</g>
        <circle cx={x} cy={y} r="4" fill="#ffb02e" />
      </g>
    ))}
  </g>
);
const petals = (x: number, y: number) => [0, 1, 2, 3, 4].map((i) => <circle key={i} cx={x + 6 * Math.cos(i * 1.257)} cy={y + 6 * Math.sin(i * 1.257)} r="4.6" />);

const LEAVES = ['M2,-84 C-14,-104 -40,-100 -48,-76 C-32,-82 -16,-80 2,-84Z', 'M2,-84 C16,-106 44,-102 52,-78 C34,-84 20,-80 2,-84Z', 'M2,-84 C-18,-86 -36,-70 -34,-48 C-24,-62 -12,-70 2,-84Z', 'M2,-84 C24,-86 40,-70 38,-48 C28,-62 16,-70 2,-84Z', 'M2,-84 C-4,-104 6,-116 20,-118 C14,-106 12,-96 2,-84Z'];
const Palm = () => (
  <g>
    <Shadow w={24} />
    <Shape d="M-9,0 C-10,-30 -6,-60 -2,-84 L8,-84 C6,-58 4,-30 9,0Z" fill="#d79a55" />
    <path d="M-8,-20 L6,-22 M-7,-40 L4,-42 M-4,-60 L5,-62" stroke={INK} stroke-width="3" stroke-linecap="round" />
    {LEAVES.map((d, i) => <Shape key={d} d={d} fill={i % 2 ? '#7fdc5c' : '#46b45a'} />)}
    <circle cx="-3" cy="-79" r="6" fill="#9a5a34" stroke={INK} stroke-width="3" />
    <circle cx="9" cy="-78" r="6" fill="#9a5a34" stroke={INK} stroke-width="3" />
  </g>
);

/** Îlot de sable avec son palmier. */
const Island = () => (
  <g>
    <ellipse cx="0" cy="4" rx="58" ry="19" fill="#8df0ee" />
    <path d="M-48,3 Q-34,-15 0,-15 Q36,-15 48,3 Q0,18 -48,3Z" fill="#ffe3a1" stroke={INK} stroke-width="4" />
    <path d="M-40,5 Q0,16 40,5 Q0,10 -40,5Z" fill="#e2b06a" />
    <g transform="translate(-4,-5) scale(.86)"><Palm /></g>
  </g>
);

const CORAL = 'M0,0 L0,-34 M0,-14 Q-22,-16 -22,-40 M0,-22 Q20,-24 20,-50 M0,-34 Q-8,-44 -8,-60 M-22,-28 L-32,-40 M20,-38 L31,-46';
const Coral = () => (
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <ellipse cx="0" cy="2" rx="38" ry="10" fill="#8df0ee" />
    <path d={CORAL} stroke={INK} stroke-width="17" />
    <path d={CORAL} stroke="#ff7a8a" stroke-width="9.5" />
    <path d={CORAL} stroke="#ffb3b0" stroke-width="3" transform="translate(-2,-1)" />
  </g>
);

const Rock = ({ tones }: { tones: Tones }) => (
  <g>
    <Shadow />
    <Shape d="M-36,0 L-28,-28 L-6,-44 L20,-36 L36,-8 L30,2 Q0,6 -36,0Z" fill={tones[1]} />
    <path d="M-6,-42 L18,-34 L2,-22 L-24,-26Z" fill={tones[0]} />
    <path d="M2,-22 L18,-34 L34,-8 L28,0 L10,2Z" fill={tones[2]} />
  </g>
);
const LavaRock = () => (
  <g>
    <Rock tones={['#8f5a72', '#5c3454', '#3d2142']} />
    <path d="M-26,-14 L-12,-20 L-4,-8 L8,-14 L14,0" fill="none" stroke="#ff7a2b" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" />
    <path d="M-26,-14 L-12,-20 L-4,-8 L8,-14 L14,0" fill="none" stroke="#ffe07a" stroke-width="1.8" stroke-linejoin="round" />
  </g>
);
const Lava = () => (
  <g>
    <path d="M-50,-6 Q-44,-24 -14,-20 Q6,-32 30,-20 Q56,-16 48,0 Q36,16 4,10 Q-40,16 -50,-6Z" fill="#ff6a1f" stroke={INK} stroke-width="4" />
    <path d="M-38,-4 Q-30,-14 -10,-11 Q8,-21 26,-12 Q42,-8 34,0 Q20,8 2,4 Q-30,8 -38,-4Z" fill="#ffc233" />
    <ellipse cx="-10" cy="-5" rx="7" ry="3.5" fill="#fff0a8" /><ellipse cx="17" cy="-8" rx="5" ry="2.6" fill="#fff0a8" />
  </g>
);
const MiniVolcano = () => (
  <g>
    <Shadow w={52} />
    <Shape d="M-52,0 Q-28,-26 -18,-66 L20,-66 Q30,-26 54,0 Q0,9 -52,0Z" fill="#74405c" />
    <path d="M8,-64 L18,-64 Q29,-26 51,0 Q30,5 10,4 Q18,-30 8,-64Z" fill="#4e2848" />
    <path d="M-18,-66 Q-10,-58 -11,-40 Q-6,-32 -3,-44 Q2,-20 7,-42 Q12,-36 12,-54 Q18,-60 20,-66Z" fill="#ff7a22" stroke={INK} stroke-width="3" stroke-linejoin="round" />
    <ellipse cx="1" cy="-66" rx="19" ry="6" fill="#ffd34a" stroke={INK} stroke-width="4" />
    <Puff stroke={3} tones={['#c98aa0', '#9a5a7c', '#74405f']} circles={[[4, -84, 9], [16, -98, 12], [2, -108, 9]]} />
  </g>
);

const Peak = ({ tones, cap }: { tones: Tones; cap?: string }) => (
  <g>
    <Shape d="M-54,0 L-26,-46 L-16,-40 L4,-98 L24,-56 L34,-62 L58,0 Q0,8 -54,0Z" fill={tones[1]} />
    <path d="M4,-95 L23,-54 L33,-59 L55,0 Q36,3 12,4 L18,-34 L4,-52Z" fill={tones[2]} />
    <path d="M-26,-43 L-16,-37 L-30,-12 L-42,-8Z" fill={tones[0]} />
    {cap && <path d="M4,-98 L15,-75 L8,-68 L2,-76 L-4,-66 L-7,-68Z" fill={cap} stroke={INK} stroke-width="3" stroke-linejoin="round" />}
  </g>
);

const Storm = () => (
  <g>
    <path d="M4,-52 L-14,-18 L0,-20 L-8,6 L22,-28 L8,-27 L20,-52Z" fill="#ffd93b" stroke={INK} stroke-width="4" stroke-linejoin="round" />
    <Puff tones={['#c5d0ff', '#8093dc', '#5262ab']} circles={[[-26, -64, 16], [26, -62, 15], [-4, -76, 22], [4, -60, 14]]} />
  </g>
);

const Crystal = ({ tones }: { tones: Tones }) => (
  <g>
    <Shadow />
    <Shape d="M-30,0 L-38,-34 L-26,-48 L-12,-30 L-10,0Z" fill={tones[1]} />
    <Shape d="M10,0 L16,-36 L30,-46 L38,-28 L30,0Z" fill={tones[2]} />
    <Shape d="M-16,2 L-20,-60 L-2,-88 L18,-60 L16,2Z" fill={tones[1]} />
    <path d="M-2,-85 L15,-59 L13,0 L1,0 L1,-54Z" fill={tones[2]} />
    <path d="M-17,-58 L-3,-82 L-1,-54 L-9,-46Z" fill={tones[0]} />
    <path d="M-34,-33 L-26,-43 L-24,-24Z" fill={tones[0]} />
  </g>
);

const Pine = () => (
  <g>
    <Shadow w={28} />
    <Shape d="M-6,0 L-6,-18 L7,-18 L7,0Z" fill="#8a5a4a" />
    {([[-12, 34], [-36, 27], [-58, 20]] as const).map(([y, w]) => (
      <g key={y}>
        <Shape d={`M${-w},${y} Q0,${y + 9} ${w},${y} L0,${y - 40}Z`} fill="#2f8f8b" />
        <path d={`M0,${y - 38} L${w * 0.62},${y - 13} L${w * 0.3},${y - 17} L${w * 0.1},${y - 8} L${-w * 0.2},${y - 17} L${-w * 0.6},${y - 12}Z`} fill="#ffffff" stroke={INK} stroke-width="2.5" stroke-linejoin="round" />
      </g>
    ))}
  </g>
);

const Planet = () => (
  <g transform="translate(0,-46) rotate(-16)">
    <path d="M-30,-4 A56,15 0 0 1 30,-4" fill="none" stroke={INK} stroke-width="13" />
    <path d="M-30,-4 A56,15 0 0 1 30,-4" fill="none" stroke="#ffd24a" stroke-width="6" />
    <circle r="31" fill="#ff8fb6" stroke={INK} stroke-width="4" />
    <path d="M12,-26.500 A29,29 0 0 1 -14,25 A34,34 0 0 0 12,-26.500Z" fill="#c9509a" />
    <path d="M-27,-10 Q-6,-3 22,-14" stroke="#ffc3d4" stroke-width="5" fill="none" stroke-linecap="round" />
    <path d="M-33,-2 C-70,20 60,28 34,-4" fill="none" stroke={INK} stroke-width="13" stroke-linecap="round" />
    <path d="M-33,-2 C-70,20 60,28 34,-4" fill="none" stroke="#ffd24a" stroke-width="6" stroke-linecap="round" />
  </g>
);
const FloatingIsle = () => (
  <g>
    <Shape d="M-48,-30 L-26,-4 L-12,-10 L0,12 L14,-8 L28,-2 L48,-30Z" fill="#5d3aa8" />
    <path d="M10,-28 L46,-28 L28,-5 L14,-10Z" fill="#442786" />
    <path d="M-52,-32 Q-40,-46 0,-46 Q42,-46 52,-32 Q36,-20 0,-20 Q-38,-20 -52,-32Z" fill="#a77cf5" stroke={INK} stroke-width="4" />
    <g transform="translate(-14,-34) scale(.5)"><Crystal tones={['#fff3b8', '#ffd24a', '#e79a2c']} /></g>
  </g>
);

const PROPS: Record<string, () => ComponentChildren> = {
  tree: () => <Tree />,
  bush: () => <Bush />,
  flowers: () => <Flowers />,
  island: () => <Island />,
  palm: () => <Palm />,
  coral: () => <Coral />,
  lava: () => <Lava />,
  lavarock: () => <LavaRock />,
  volcano: () => <MiniVolcano />,
  storm: () => <Storm />,
  mesa: () => <Peak tones={['#b9caff', '#7288cf', '#475a9f']} />,
  amethyst: () => <Crystal tones={['#fff6c4', '#ffd93b', '#e8a02b']} />,
  pine: () => <Pine />,
  ice: () => <Crystal tones={['#ffffff', '#9fe3ff', '#5cb2ee']} />,
  snowpeak: () => <Peak tones={['#e4f5ff', '#a5d4f5', '#6ca9de']} cap="#ffffff" />,
  planet: () => <Planet />,
  isle: () => <FloatingIsle />,
  stardust: () => <Crystal tones={['#ffd9ff', '#e57ae6', '#9c45c9']} />,
};

export type PropName = string;

export function Prop({ name, x, y, s = 1, flip = false }: { name: PropName; x: number; y: number; s?: number; flip?: boolean }) {
  return <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`}>{PROPS[name]?.()}</g>;
}
