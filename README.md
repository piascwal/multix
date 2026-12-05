# ⚡ Multi Fusion — Les Tables en Feu

Jeu web (Preact + TypeScript strict, build Vite) pour s'entraîner aux
tables de multiplication : mode QCM ou clavier, mode Classique ou Time
Attack, combos, badges et classements locaux.

## Démo

👉 https://piascwal.github.io/multix/

Déployé automatiquement sur GitHub Pages via GitHub Actions à chaque
push sur `main` (voir [.github/workflows/deploy.yml](.github/workflows/deploy.yml)).

## Développement local

```bash
npm install
npm run dev       # serveur de dev avec rechargement à chaud
npm run typecheck # tsc --noEmit (strict)
npm run lint      # eslint
npm test          # vitest (logique de jeu pure : scoring, questions, badges, classement)
npm run sprites   # images des multimon depuis la banque de sprites (facultatif)
npm run build     # build de prod dans dist/
```

## Structure

- [src/game/](src/game) — logique pure et testée (questions, scoring,
  difficulté, badges, classement), indépendante de l'UI.
- [src/components/](src/components) — écrans et composants Preact.
- [src/net/](src/net) — duel sur deux appareils (Wi-Fi ou code de
  salon) via [lan-kit](https://github.com/piascwal/lan-kit).
- [src/effects.ts](src/effects.ts) — effets visuels éphémères (flash,
  étincelles, confettis, toasts), en manipulation DOM directe assumée.
- [public/](public) — favicon, icônes PWA, manifest, copiés tels quels.

## Multimon

Avant une partie solo, le joueur choisit son **multimon**, une créature compagnon (6 types : feu, eau,
plante, foudre, glace, cosmos) qui évolue tous les 500 points, du bébé tout mignon à sa forme ultime
(12 évolutions, `src/game/multimon/`).

- **Téléphone** : rien pendant la partie, pour ne pas couper le rythme. À la fin, le multimon repart de sa
  forme bébé et évolue une forme après l'autre jusqu'à celle atteinte (on ne sait pas où ça s'arrête).
- **Tablette** (écran de 760 px ou plus) : le multimon est à côté des questions et évolue en direct, sans
  pause ; la révélation de fin de partie reprend le tout.
- Les évolutions découvertes restent sur l'appareil : le choix du multimon montre les formes déjà vues et
  la silhouette des autres.

Les images viennent de la banque de sprites ([piascwal/sprite-bank](https://github.com/piascwal/sprite-bank),
onglet Multimon de l'atelier, avec les prompts de génération) : `npm run sprites` les copie dans
`src/assets/multimons/` (non versionné, refait par la CI avant chaque build). Tant qu'une évolution n'a
pas d'image, le jeu dessine un multimon de remplacement qui grandit avec elle.

## Roadmap

Le plan d'évolution technique (stack TypeScript strict, tests, tooling,
puis app mobile — y compris un futur mode duel) est détaillé dans
[ROADMAP.md](ROADMAP.md).
