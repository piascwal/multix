/// <reference types="vite/client" />
// Images du monde des multimon (dresseur, gardiens, œuf…), copiées depuis la banque de sprites par
// `npm run sprites` dans src/assets/monde/<id>/<n>.webp (dossier non versionné). Sans elles, le jeu
// garde ses icônes de remplacement.

const files = import.meta.glob<string>("../../assets/monde/*/*.{webp,png}", {
  eager: true,
  query: "?url",
  import: "default",
});

const byVariant = new Map<string, string>();
for (const [path, url] of Object.entries(files)) {
  const match = /monde\/([^/]+)\/(\d+)\.\w+$/.exec(path);
  if (match) byVariant.set(`${match[1]}/${Number(match[2]) - 1}`, url);
}

/** Variantes du dresseur et des gardiens, dans l'ordre des fiches de la banque. */
export const TRAINER = { idle: 0, joy: 1, sad: 2 } as const;
export const GUARDIAN = { challenge: 0, beaten: 1 } as const;
export const EGG = { whole: 0, cracked: 1, open: 2 } as const;
export const CHEST = { closed: 0, open: 1 } as const;

/** URL de l'image d'une variante (0 = la première), ou undefined si elle n'est pas encore dessinée. */
export function worldImage(id: string, variant = 0): string | undefined {
  return (
    byVariant.get(`${id}/${variant}`) ??
    (variant > 0 ? byVariant.get(`${id}/0`) : undefined)
  );
}

export const guardianId = (zoneId: string) => `gardien-${zoneId}`;

/** Badge d'une zone (0 = la Prairie), ou undefined sans image. */
export const badgeImage = (zone: number) => byVariant.get(`badges/${zone}`);

/** Coffre du niveau bonus, fermé ou ouvert, ou undefined sans image. */
export const chestImage = (state: keyof typeof CHEST) => worldImage('coffre', CHEST[state]);
