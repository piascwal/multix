// Effets visuels propres au type d'un multimon (feu, eau, plante, foudre, glace, cosmos) : des particules
// en DOM direct qui s'auto-suppriment, comme les autres effets éphémères du jeu (src/effects.ts).
import './typeFx.css';

export type FxKind = 'feu' | 'eau' | 'plante' | 'foudre' | 'glace' | 'cosmos';

const KIND_BY_ID: Record<string, FxKind> = {
  braizou: 'feu',
  plouffy: 'eau',
  germillon: 'plante',
  voltik: 'foudre',
  givrou: 'glace',
  nebulo: 'cosmos',
};

export const fxKindOf = (multimonId: string): FxKind => KIND_BY_ID[multimonId] ?? 'cosmos';

/** Forme de particule de chaque type (classe CSS fx-<forme>), et sa façon de bouger. */
const SHAPES: Record<FxKind, { shapes: string[]; drift: 'up' | 'down' | 'out' }> = {
  feu: { shapes: ['flame', 'ember', 'ember'], drift: 'up' },
  eau: { shapes: ['bubble', 'drop', 'bubble'], drift: 'up' },
  plante: { shapes: ['leaf', 'leaf', 'petal'], drift: 'out' },
  foudre: { shapes: ['bolt', 'spark', 'spark'], drift: 'out' },
  glace: { shapes: ['flake', 'shard', 'flake'], drift: 'down' },
  cosmos: { shapes: ['star', 'star', 'dot'], drift: 'out' },
};

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const pickOne = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;

function reducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

function spawn(kind: FxKind, x: number, y: number, dx: number, dy: number, size: number, delay: number, life: number): void {
  const el = document.createElement('div');
  el.className = `fx-p fx-${kind} fx-${pickOne(SHAPES[kind].shapes)}`;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.setProperty('--dx', `${dx}px`);
  el.style.setProperty('--dy', `${dy}px`);
  el.style.setProperty('--s', `${size}`);
  el.style.setProperty('--rot', `${rand(-540, 540)}deg`);
  el.style.animationDuration = `${life}ms`;
  el.style.animationDelay = `${delay}ms`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), life + delay + 100);
}

/** Explosion de particules depuis un point (révélation d'une évolution). */
export function burstFx(kind: FxKind, x: number, y: number, power = 1): void {
  const count = Math.round((reducedMotion() ? 10 : 34) * power);
  const drift = SHAPES[kind].drift;
  for (let i = 0; i < count; i++) {
    const angle = rand(0, Math.PI * 2);
    const dist = rand(90, 260) * Math.min(power, 1.6);
    const lift = drift === 'up' ? -rand(60, 200) : drift === 'down' ? rand(60, 200) : 0;
    spawn(kind, x, y, Math.cos(angle) * dist, Math.sin(angle) * dist + lift, rand(0.6, 1.6), rand(0, 120), rand(900, 1600));
  }
}

/** Particules attirées vers un point : l'énergie se concentre avant une évolution. */
export function convergeFx(kind: FxKind, x: number, y: number): void {
  if (reducedMotion()) return;
  for (let i = 0; i < 16; i++) {
    const angle = rand(0, Math.PI * 2);
    const dist = rand(160, 280);
    const sx = x + Math.cos(angle) * dist;
    const sy = y + Math.sin(angle) * dist;
    const el = document.createElement('div');
    el.className = `fx-p fx-${kind} fx-${pickOne(SHAPES[kind].shapes)} fx-in`;
    el.style.left = `${sx}px`;
    el.style.top = `${sy}px`;
    el.style.setProperty('--dx', `${x - sx}px`);
    el.style.setProperty('--dy', `${y - sy}px`);
    el.style.setProperty('--s', `${rand(0.5, 1.1)}`);
    el.style.setProperty('--rot', `${rand(-360, 360)}deg`);
    el.style.animationDuration = '700ms';
    el.style.animationDelay = `${rand(0, 250)}ms`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1100);
  }
}

/**
 * Évolution débloquée pendant la partie : les bords de l'écran s'illuminent aux couleurs du type et des
 * particules traversent l'écran, sans montrer la créature ni gêner les réponses (aucun clic capté).
 */
export function unlockFx(kind: FxKind, label: string): void {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const glow = document.createElement('div');
  glow.className = `fx-edge fx-${kind}`;
  document.body.appendChild(glow);
  setTimeout(() => glow.remove(), 1500);

  const pill = document.createElement('div');
  pill.className = `fx-pill fx-${kind}`;
  pill.textContent = label;
  document.body.appendChild(pill);
  setTimeout(() => pill.remove(), 1800);

  const count = reducedMotion() ? 8 : 26;
  const drift = SHAPES[kind].drift;
  for (let i = 0; i < count; i++) {
    const x = rand(0, w);
    const fromBottom = drift !== 'down';
    const y = fromBottom ? h + 10 : -10;
    const travel = rand(h * 0.35, h * 0.8) * (fromBottom ? -1 : 1);
    spawn(kind, x, y, rand(-60, 60), travel, rand(0.7, 1.5), rand(0, 400), rand(1100, 1700));
  }
}
