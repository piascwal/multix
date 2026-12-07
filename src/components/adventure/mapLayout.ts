// Géométrie de la carte de l'aventure : les niveaux montent de bas en haut, zone par zone, sur un chemin
// qui serpente. Positions en % de la largeur (x) et en pixels depuis le haut (y).
import { LEVELS, ZONES } from '../../game/adventure/levels';

export const NODE_GAP = 112;
export const ZONE_HEADER = 150;
const BOTTOM_PAD = 90;
const TOP_PAD = 40;
const PER_ZONE = LEVELS.length / ZONES.length;

/** Le compagnon attend à côté de son niveau, du côté où il y a de la place, sans cacher le numéro. */
export const tokenSide = (index: number): 'left' | 'right' => (nodePosition(index).x > 50 ? 'left' : 'right');
export const ZONE_HEIGHT = PER_ZONE * NODE_GAP + ZONE_HEADER;
export const MAP_HEIGHT = TOP_PAD + ZONES.length * ZONE_HEIGHT + BOTTOM_PAD;

/** Abscisse de chaque niveau dans sa zone : le chemin serpente, le boss est au centre. */
const X = [36, 64, 72, 50, 28, 34, 60, 72, 56, 30, 38, 50];

export interface Point {
  x: number;
  y: number;
}

export function nodePosition(index: number): Point {
  const level = LEVELS[Math.min(index, LEVELS.length - 1)]!;
  const fromBottom = BOTTOM_PAD + level.zone * ZONE_HEIGHT + level.step * NODE_GAP + NODE_GAP / 2;
  return { x: X[level.step % X.length]!, y: MAP_HEIGHT - fromBottom };
}

/** Haut et bas (en px) du bandeau d'une zone. */
export function zoneBand(zone: number): { top: number; height: number } {
  const bottom = BOTTOM_PAD + zone * ZONE_HEIGHT;
  // la première zone descend jusqu'en bas de la carte
  return { top: MAP_HEIGHT - bottom - ZONE_HEIGHT, height: ZONE_HEIGHT + (zone === 0 ? BOTTOM_PAD : 0) };
}

/** Chemin SVG en pixels (carte large de `width`) qui relie ces niveaux par des courbes douces. */
export function pathThrough(indexes: readonly number[], width: number): string {
  const pts = indexes.map(nodePosition).map((p) => ({ x: (p.x * width) / 100, y: p.y }));
  if (!pts.length) return '';
  let d = `M${pts[0]!.x},${pts[0]!.y}`;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    const my = (a.y + b.y) / 2;
    d += ` C${a.x},${my} ${b.x},${my} ${b.x},${b.y}`;
  }
  return d;
}

export const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
