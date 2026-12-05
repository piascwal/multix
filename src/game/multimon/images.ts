/// <reference types="vite/client" />
// Images des évolutions, copiées depuis la banque de sprites par `npm run sprites` dans
// src/assets/multimons/<id>/<nn>.webp (dossier non versionné). Sans elles, le jeu dessine un multimon
// de remplacement (voir MultimonAvatar).

const files = import.meta.glob<string>('../../assets/multimons/*/*.{webp,png}', {
  eager: true,
  query: '?url',
  import: 'default',
});

const byStage = new Map<string, string>();
for (const [path, url] of Object.entries(files)) {
  const match = /multimons\/([^/]+)\/(\d+)\.\w+$/.exec(path);
  if (match) byStage.set(`${match[1]}/${Number(match[2]) - 1}`, url);
}

/** URL de l'image d'une évolution (0 = forme bébé), ou undefined si elle n'est pas encore dessinée. */
export function multimonImage(id: string, stage: number): string | undefined {
  return byStage.get(`${id}/${stage}`);
}
