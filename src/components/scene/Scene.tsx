import { INK, PALETTES } from './palettes';
import { Prop, Puff } from './props';

type Placed = readonly [name: string, x: number, y: number, scale: number];

/** Éléments de chaque décor : au loin (posés sur la ligne d'horizon), puis au premier plan, sur les bords. */
const DRESSING: Record<string, { back: readonly Placed[]; front: readonly Placed[] }> = {
  prairie: {
    back: [['tree', 52, 4, 0.8], ['tree', 348, -2, 0.95], ['tree', 306, 10, 0.6], ['bush', 118, 16, 0.6]],
    front: [['flowers', 28, 62, 0.9], ['bush', 382, 74, 1], ['flowers', 336, 52, 0.7]],
  },
  lagon: {
    back: [['island', 62, 2, 0.95], ['island', 346, -2, 1.1]],
    front: [['coral', 24, 70, 0.9], ['palm', 388, 84, 1.2], ['coral', 344, 58, 0.55]],
  },
  volcan: {
    back: [['volcano', 324, 4, 1.7], ['volcano', 62, 6, 1]],
    front: [['lavarock', 24, 66, 0.9], ['lava', 356, 56, 0.9], ['lavarock', 394, 88, 0.9]],
  },
  orage: {
    back: [['mesa', 60, 8, 1.4], ['mesa', 340, 8, 1.7], ['storm', 118, -128, 0.9], ['storm', 300, -170, 0.75]],
    front: [['amethyst', 24, 72, 0.75], ['amethyst', 382, 72, 0.9]],
  },
  glacier: {
    back: [['snowpeak', 72, 8, 1.6], ['snowpeak', 338, 6, 1.9], ['pine', 150, 14, 0.55], ['pine', 262, 14, 0.5]],
    front: [['pine', 22, 74, 1.05], ['ice', 384, 72, 0.9]],
  },
  cosmos: {
    back: [['planet', 330, -120, 1.5], ['isle', 74, -66, 0.9], ['stardust', 46, 12, 0.7], ['stardust', 356, 12, 0.85]],
    front: [['stardust', 20, 72, 0.7], ['isle', 380, 84, 0.8]],
  },
};

const STARS = [[30, -330], [90, -270], [150, -350], [210, -290], [262, -345], [370, -300], [180, -210], [120, -180], [250, -230], [385, -200], [20, -190], [60, -400], [320, -420], [220, -430]] as const;

interface SceneProps {
  zone: string;
  /** Part de la hauteur occupée par le ciel (0 à 1). */
  horizon?: number;
  /** Hauteur du dessin pour 400 unités de large : plus elle est grande, plus le décor paraît lointain. */
  height?: number;
  class?: string;
}

/** Paysage d'une zone : ciel, relief au loin, collines et premier plan. Les personnages se posent devant. */
export function Scene({ zone, horizon = 0.6, height = 500, class: cls = '' }: SceneProps) {
  const p = PALETTES[zone] ?? PALETTES.prairie!;
  const set = DRESSING[zone] ?? DRESSING.prairie!;
  const top = -height * horizon;
  const bottom = height * (1 - horizon);
  const id = `sky-${zone}`;
  const night = zone === 'cosmos' || zone === 'orage';
  const place = ([name, x, y, s]: Placed) => <Prop key={`${name}${x}`} name={name} x={x} y={y} s={s} flip={x > 200} />;
  return (
    <svg class={`scene ${cls}`} viewBox={`0 ${top} 400 ${height}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1={top} x2="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color={p.sky[0]} />
          <stop offset=".6" stop-color={p.sky[1]} />
          <stop offset="1" stop-color={p.sky[2]} />
        </linearGradient>
      </defs>
      <rect x="-400" y={top - 400} width="1200" height={height * horizon + 420} fill={p.sky[0]} />
      <rect x="-400" y={top} width="1200" height={height * horizon + 20} fill={`url(#${id})`} />
      <g fill={p.sun}>
        <circle cx="200" cy="-66" r="190" opacity=".13" />
        <circle cx="200" cy="-66" r="136" opacity=".18" />
        <circle cx="200" cy="-66" r="86" opacity=".35" />
      </g>
      {night && STARS.map(([x, y]) => <path key={`${x}${y}`} d={`M${x},${y - 6} L${x + 1.6},${y - 1.6} L${x + 6},${y} L${x + 1.6},${y + 1.6} L${x},${y + 6} L${x - 1.6},${y + 1.6} L${x - 6},${y} L${x - 1.6},${y - 1.6}Z`} fill="#fff6cf" />)}
      {zone === 'glacier' && (
        <g fill="none" stroke-linecap="round" opacity=".55">
          <path d="M-20,-250 C80,-330 150,-200 250,-280 S400,-300 440,-250" stroke="#7dffd0" stroke-width="26" />
          <path d="M-20,-216 C90,-290 160,-170 260,-244 S400,-262 440,-220" stroke="#c9a5ff" stroke-width="14" />
        </g>
      )}
      <g class="scene-clouds">
        <g transform="translate(74,-218) scale(.8)"><Puff tones={['#fff', p.cloud[0], p.cloud[1]]} circles={[[-34, 0, 17], [32, 2, 16], [-8, -14, 25], [14, 0, 18]]} /></g>
        <g transform="translate(336,-262) scale(.62)"><Puff tones={['#fff', p.cloud[0], p.cloud[1]]} circles={[[-34, 0, 17], [32, 2, 16], [-4, -14, 25], [12, 0, 18]]} /></g>
      </g>
      <path d="M-400,30 L-400,-40 Q-300,-90 -200,-40 T0,-46 Q46,-96 104,-58 T210,-52 Q262,-100 318,-62 T400,-52 T800,-60 L800,30Z" fill={p.far} />
      <path d="M-400,60 L-400,0 Q-200,-40 0,-6 Q90,-42 190,-12 T400,-14 T800,-10 L800,60Z" fill={p.mid[0]} stroke={INK} stroke-width="3.500" />
      <path d="M-400,60 L-400,14 Q-200,-20 0,10 Q90,-20 190,4 T400,4 T800,8 L800,60Z" fill={p.mid[1]} />
      {set.back.map(place)}
      {zone === 'lagon' && <path d="M60,16 h34 M150,10 h26 M250,18 h40 M200,26 h22" stroke="#c9fbf6" stroke-width="4" stroke-linecap="round" />}
      <path d={`M-400,${bottom + 400} L-400,40 Q-200,10 0,34 Q110,10 220,28 T400,30 T800,30 L800,${bottom + 400}Z`} fill={zone === 'lagon' ? '#ffdf9b' : p.ground} stroke={INK} stroke-width="4" />
      <path d="M-400,46 Q-200,16 0,40 Q110,16 220,34 T400,36 T800,36 L800,48 Q600,46 400,48 T220,46 Q110,30 0,54 Q-200,34 -400,60Z" fill={zone === 'lagon' ? '#fff3cd' : p.light} />
      <g fill={zone === 'lagon' ? '#efc078' : p.shade} opacity=".7">
        {[[70, 92, 26], [300, 104, 34], [170, 128, 30], [40, 150, 34], [350, 160, 30], [220, 190, 40], [90, 220, 36], [330, 240, 40]].map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx={r} ry={r! * 0.16} />)}
      </g>
      {set.front.map(place)}
    </svg>
  );
}
