import type { MultimonInfo } from '../../game/multimon/roster';
import './multimon.css';
import { multimonImage } from '../../game/multimon/images';

interface MultimonAvatarProps {
  multimon: MultimonInfo;
  stage: number;
  /** Silhouette noire : évolution pas encore découverte. */
  hidden?: boolean;
  class?: string;
}

/**
 * Un multimon à une évolution donnée : l'image de la banque si elle existe, sinon une créature dessinée
 * qui grandit, se couvre de pointes, d'ailes, d'auras et d'une couronne au fil des évolutions.
 */
export function MultimonAvatar({ multimon, stage, hidden = false, class: extra = '' }: MultimonAvatarProps) {
  const cls = `mm-avatar${hidden ? ' mm-hidden' : ''} ${extra}`;
  const src = multimonImage(multimon.id, stage);
  if (src) return <img class={cls} src={src} alt={hidden ? '?' : multimon.stages[stage]} draggable={false} />;
  return <FallbackCreature multimon={multimon} stage={stage} class={cls} />;
}

function FallbackCreature({ multimon, stage, class: cls }: { multimon: MultimonInfo; stage: number; class: string }) {
  const last = multimon.stages.length - 1;
  const t = last > 0 ? stage / last : 0;
  const r = 34 + t * 28; // rayon du corps
  const cy = 112 - t * 6;
  const top = cy - r;
  const grad = `mmg-${multimon.id}`;
  const spikes = Math.min(2 + Math.floor(stage / 2), 7);
  const spikeLen = 8 + t * 26;
  const eye = 9 - t * 3;
  const fierce = stage >= 6;

  const spikePaths = Array.from({ length: spikes }, (_, i) => {
    const a = Math.PI * (0.2 + (0.6 * (i + 0.5)) / spikes);
    const bx = 100 - Math.cos(a) * r * 0.85;
    const by = cy - Math.sin(a) * r * 0.85;
    const tx = 100 - Math.cos(a) * (r + spikeLen);
    const ty = cy - Math.sin(a) * (r + spikeLen);
    const w = 6 + t * 5;
    const nx = Math.sin(a) * w;
    const ny = -Math.cos(a) * w;
    return `M${bx - nx},${by - ny} L${tx},${ty} L${bx + nx},${by + ny} Z`;
  });

  return (
    <svg class={cls} viewBox="0 0 200 200" role="img" aria-label={multimon.stages[stage]}>
      <defs>
        <radialGradient id={grad} cx="40%" cy="35%" r="70%">
          <stop offset="0%" stop-color={multimon.accent} />
          <stop offset="70%" stop-color={multimon.color} />
        </radialGradient>
      </defs>
      {stage >= 11 && <circle class="mm-halo" cx="100" cy={top + 4} r={r * 0.9} fill="none" stroke={multimon.accent} stroke-width="5" />}
      {stage >= 7 && (
        <g class="mm-aura" stroke={multimon.color} fill="none" style={{ transformOrigin: `100px ${cy}px` }}>
          <circle cx="100" cy={cy} r={r + 18} stroke-width="3" opacity=".5" />
          {stage >= 9 && <circle cx="100" cy={cy} r={r + 30} stroke-width="2" opacity=".35" />}
        </g>
      )}
      {stage >= 5 && (
        <g fill={multimon.accent} opacity=".85">
          <path d={`M${100 - r * 0.6},${cy} Q${100 - r - 30 - t * 20},${cy - r - 20} ${100 - r - 10 - t * 30},${cy + 10} Z`} />
          <path d={`M${100 + r * 0.6},${cy} Q${100 + r + 30 + t * 20},${cy - r - 20} ${100 + r + 10 + t * 30},${cy + 10} Z`} />
        </g>
      )}
      <g fill={multimon.accent}>
        {spikePaths.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <ellipse cx={100 - r * 0.45} cy={cy + r * 0.9} rx={r * 0.28} ry={r * 0.16} fill={multimon.color} />
      <ellipse cx={100 + r * 0.45} cy={cy + r * 0.9} rx={r * 0.28} ry={r * 0.16} fill={multimon.color} />
      <circle cx="100" cy={cy} r={r} fill={`url(#${grad})`} stroke="#0d0d24" stroke-width="3" />
      <ellipse cx="100" cy={cy + r * 0.35} rx={r * 0.55} ry={r * 0.45} fill="#fff" opacity=".22" />
      {[-1, 1].map((side) => (
        <g key={side}>
          <circle cx={100 + side * r * 0.36} cy={cy - r * 0.05} r={eye} fill="#0d0d24" />
          <circle cx={100 + side * r * 0.36 - eye * 0.3} cy={cy - r * 0.05 - eye * 0.35} r={eye * 0.38} fill="#fff" />
          {fierce && (
            <path
              d={`M${100 + side * r * 0.12},${cy - r * 0.2} L${100 + side * r * 0.58},${cy - r * 0.36}`}
              stroke="#0d0d24"
              stroke-width="4"
              stroke-linecap="round"
            />
          )}
        </g>
      ))}
      <path d={`M${100 - r * 0.14},${cy + r * 0.3} Q100,${cy + r * 0.42} ${100 + r * 0.14},${cy + r * 0.3}`} stroke="#0d0d24" stroke-width="3" fill="none" stroke-linecap="round" />
      <text x="100" y={cy - r * 0.42} text-anchor="middle" font-size={10 + t * 10} font-weight="900" fill={multimon.accent} stroke="#0d0d24" stroke-width="1">
        ×
      </text>
      {stage >= 9 && (
        <g class="mm-orbit" fill={multimon.accent} style={{ transformOrigin: `100px ${cy}px` }}>
          <circle cx="100" cy={cy - r - 34} r="5" />
          <circle cx="100" cy={cy + r + 34} r="4" />
          <circle cx={100 - r - 34} cy={cy} r="3" />
        </g>
      )}
    </svg>
  );
}
