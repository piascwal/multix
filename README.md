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
- [src/net/](src/net) — multi sur plusieurs appareils (Wi-Fi ou code
  de salon) via [lan-kit](https://github.com/piascwal/lan-kit).
- [src/effects.ts](src/effects.ts) — effets visuels éphémères (flash,
  étincelles, confettis, toasts), en manipulation DOM directe assumée.
- [public/](public) — favicon, icônes PWA, manifest, copiés tels quels.

## Direction artistique

Tout le jeu suit la main des multimon : contour encre (`--ink`), aplats francs en trois tons, lettrage rond
(Titan One, texte en Baloo 2) et **× doré** (celui que portent les multimon, les badges, l'œuf et le coffre).

- `src/components/scene/` : décors dessinés en SVG, un par zone (`palettes.ts` pour les couleurs, `props.tsx`
  pour les éléments, `Scene.tsx` pour les paysages, `MapZone.tsx` pour le terrain de la carte). `Backdrop` pose un
  paysage derrière un écran.
- `src/theme*.css` : chargés après les feuilles des composants (voir `main.tsx`). Les réglages communs et la carte
  sont dans `theme.css`, l'écran de partie dans `theme-play.css`, les menus et bilans dans `theme-menus.css`, le duel
  et le multi dans `theme-duel.css`, les évolutions et scènes de vie dans `theme-reveal.css`.

## Modes du duel et du multi

En duel sur un téléphone comme en multi Wi-Fi, on choisit un mode et sa longueur (`src/game/arena/`) :

- **Course** : même question pour tous, le plus rapide marque ; premier à 10, 20, 30 ou 50 points. En
  multi, chacun choisit un multimon qu'on voit avancer sur une piste vers la ligne d'arrivée.
- **Time Attack** : chacun ses questions, à son rythme, avec son propre compteur (30 s, 1 min ou 2 min) ;
  +2 s ou +1 s par bonne réponse, -3 s par erreur, et le compteur fond 15 % plus vite toutes les 20 s.
  On voit fondre celui des autres ; le dernier à qui il reste du temps gagne.
- **Combat** : chacun entre avec son multimon (100, 150 ou 250 PV). Même question pour tous, au même
  moment, comme en course : le premier qui répond juste attaque l'adversaire le plus en forme, la
  question se ferme pour les autres et on passe à la suivante. Dégâts : 10 en moins de 1,5 s, 4 au-delà
  de 8 s, linéaire entre les deux, +2 % par évolution atteinte et ×1,25 contre le type dominé (feu > plante > eau > feu,
  foudre > cosmos > glace > foudre). Une erreur coûte 3 PV. Le dernier multimon debout gagne.

En multi, l'hôte choisit le mode dans le salon et chaque joueur choisit son multimon. En course et en
combat, le handicap bloque les réponses du joueur au début de chaque question, le temps qu'une barre
orange se vide ; son temps de réaction compte à partir de là, et l'arbitre y ajoute le handicap (ce qui
revient au même). En Time Attack, il s'ajoute au temps de chaque réponse pour le bonus. L'hôte fait
tourner la partie (`ArenaEngine`) et diffuse les jauges de tous. En partie, tous les scores (ou jauges)
sont en haut, au même niveau, le sien marqué « Toi » ; l'issue de chaque manche s'affiche en grand sur
notre panneau : vert si on gagne, rouge avec le nom du gagnant sinon.

## Solo : Aventure et Dojo

Le bouton **Solo** de l'accueil ouvre deux modes :

- **Aventure** (`src/game/adventure/`, `src/components/adventure/`) : une carte de 72 niveaux en 6 zones de 12
  (Prairie, Lagon, Volcan, Pics Orageux, Glacier, Nébuleuse). Un niveau se gagne en donnant assez de bonnes
  réponses avant la fin du chrono (Time Attack) : de 8 au premier niveau à 25 au dernier, avec un chrono de
  départ qui passe de 30 à 21 s ; chaque zone travaille ses tables seules, puis mélangées avec celles des
  zones d'avant. 1 à 3 étoiles selon les erreurs. On part seul : le premier niveau d'une zone fait
  rencontrer son multimon (silhouette, puis révélation), qui gagne **une évolution par niveau** de sa zone,
  jusqu'à sa forme ultime au boss. Au retour sur la carte, les étoiles tombent, le chemin se trace, le
  compagnon marche jusqu'au niveau suivant (il attend à côté, sans cacher le numéro), puis une petite scène
  de vie se joue (goûter, sieste, danse, papillon, ballon…) ; l'entrée dans une zone s'annonce en grand.
- **Dojo** : le solo libre (tables, réponse, défi au choix), où l'on choisit d'abord le multimon à
  entraîner. Il **garde ses points d'évolution** d'une partie à l'autre (`src/game/multimon/dojo.ts`). Sans jouer avec lui,
  il perd une évolution à intervalle régulier : la durée réglée (7 jours par défaut) répartie sur ses 12
  évolutions, arrondie à l'heure, soit une toutes les 14 h (`hoursPerStage`). Durée réglable dans Solo >
  Réglages (3 à 14 jours, ou jamais), qui permet aussi de remettre l'aventure au niveau 1 ou tous les
  multimon du dojo en bébé (second appui pour confirmer). À l'arrivée au dojo, une
  animation montre ceux qui ont régressé. Chaque carte montre la forme du multimon (en
  forme, « joue vite », « il régresse »), et la fin de partie propose de rejouer avec un autre. En combat,
  un multimon entre avec l'évolution qu'il a aujourd'hui au dojo.

## Bilan de fin de partie

Après chaque partie du dojo, le panneau **Ton bilan** analyse chaque réponse
(`src/game/review.ts`, `reviewText.ts`, `facts.ts`). Il raisonne par **calcul** : 3 × 7 et 7 × 3 sont le
même calcul, qui compte pour la table de 3 et pour celle de 7 dès que les deux sont jouées.

- **erreurs par table** : une table est à réviser dès 2 erreurs, ou 1 erreur sur 3 questions ou moins ;
- **hésitations** : une table juste mais lente (au moins 1,5 fois le temps moyen du joueur et 2,5 s),
  comparée à la table la plus rapide (« 2,8 s de plus que sur la table de 5 que tu connais mieux ») ;
- **calculs à retenir**, avec les confusions avec un calcul voisin (7 × 8 = 56, pas 48 = 6 × 8) ;
- **baisse en fin de partie** (précision qui chute d'au moins 25 points entre les deux moitiés) ;
- **tables qui restent fragiles** d'une partie à l'autre (10 dernières parties gardées sur l'appareil,
  `reviewHistory.ts`) ;
- **points forts**, ou « rien à retravailler » quand tout est bon ;
- **niveau bonus** : jusqu'à 6 calculs fragiles (erreurs de la partie, hésitations, calculs ratés plusieurs
  fois sur les parties précédentes), posés dans les deux sens ; les points d'évolution y comptent double, et
  il n'entre pas au classement ;
- **détail par table** : une pastille par réponse (verte juste, rouge fausse), puis le temps moyen.

## Multimon

Six créatures compagnons (feu, eau, plante, foudre, glace, cosmos), 12 évolutions chacune, une tous les
500 points (`src/game/multimon/`).

- **Téléphone** : rien pendant la partie, pour ne pas couper le rythme. À la fin, le multimon repart de la
  forme qu'il avait au début et évolue une forme après l'autre jusqu'à celle atteinte.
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
