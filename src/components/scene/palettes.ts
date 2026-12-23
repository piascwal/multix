// Couleurs des décors, zone par zone : aplats francs en trois tons (clair, plein, ombre) et contour encre,
// comme les images des multimon.

/** Contour de tous les dessins et de l'interface. */
export const INK = '#23143f';

export interface ScenePalette {
  sky: readonly [string, string, string];
  sun: string;
  cloud: readonly [string, string];
  far: string;
  mid: readonly [string, string];
  ground: string;
  light: string;
  shade: string;
}

export const PALETTES: Record<string, ScenePalette> = {
  prairie: { sky: ['#2f9df0', '#7fd3ff', '#dff7ff'], sun: '#ffffff', cloud: ['#ffffff', '#cfeaff'], far: '#7cc9c0', mid: ['#8edc6a', '#5fbf5c'], ground: '#58bf4f', light: '#93e066', shade: '#389746' },
  lagon: { sky: ['#1785e0', '#4fc6f5', '#d2fbf2'], sun: '#ffffff', cloud: ['#ffffff', '#c4eefa'], far: '#4db5b8', mid: ['#3fd0d6', '#1fa9cf'], ground: '#25b4d8', light: '#62dfe6', shade: '#148dc2' },
  volcan: { sky: ['#54163f', '#c93a3c', '#ffb347'], sun: '#ffe08a', cloud: ['#a5405a', '#70284f'], far: '#7d2748', mid: ['#8e3a4a', '#672843'], ground: '#8f3448', light: '#d4604f', shade: '#662444' },
  orage: { sky: ['#1b2360', '#4a63b8', '#ffd08a'], sun: '#fff0b0', cloud: ['#8298dc', '#5367b0'], far: '#4458a6', mid: ['#7d97de', '#5670bd'], ground: '#5673bf', light: '#86a6ee', shade: '#3f589f' },
  glacier: { sky: ['#1b4fb0', '#58b4f0', '#e2f8ff'], sun: '#ffffff', cloud: ['#ffffff', '#b9dff8'], far: '#8cc4ee', mid: ['#d6efff', '#9fcdf0'], ground: '#cfeaff', light: '#ffffff', shade: '#93c6ee' },
  cosmos: { sky: ['#150a45', '#4a1f96', '#d25ac4'], sun: '#ffe08a', cloud: ['#7a3fc4', '#54299a'], far: '#5a2aa0', mid: ['#8550d8', '#5f35ad'], ground: '#5b34ab', light: '#8a5ce0', shade: '#3d2183' },
};
