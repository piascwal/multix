# Roadmap technique — Multi Fusion

## 1. État actuel

Le jeu est passé d'un `index.html` monolithique (~1600 lignes, CSS+JS
inline, sans build, sans types, sans tests) à une base **Vite + Preact +
TypeScript strict** :

- `src/game/` : logique pure et testée (questions, scoring, difficulté,
  badges, classement, duel), 100% indépendante de l'UI.
- `src/components/` : écrans et composants Preact — mode solo (Classique
  / Time Attack) et mode Duel (2 joueurs, premier à 10 points).
- 45 tests Vitest sur `src/game/`, ESLint + `tsc --noEmit` en strict,
  le tout exécuté en CI avant chaque déploiement.
- PWA installable et jouable hors-ligne (service worker via
  `vite-plugin-pwa`).

Reste en `localStorage` (limite connue, cf. §2 dernière ligne) : le
classement, toujours isolé derrière `src/game/leaderboard.ts`.

## 2. Stack cible

| Avant | Maintenant | Pourquoi |
|---|---|---|
| HTML/CSS/JS inline, un seul fichier | ✅ **Vite + TypeScript strict** | build quasi instantané, zéro config, bon support PWA (`vite-plugin-pwa` à ajouter) |
| Pas de types | ✅ `tsconfig.json` en `strict: true` + `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` | la logique de jeu (scores, multiplicateurs, pool de questions) est arithmétique et donc idéale pour être sécurisée par les types |
| Pas de framework UI | ✅ **Preact** (~3kb, hooks/JSX) | choisi en prévision du **mode duel** (§5) : un composant `PlayerPanel` instancié deux fois plutôt que deux chemins de code DOM dupliqués à la main. Solid.js aurait été plus performant mais moins familier ; vanilla aurait obligé à dupliquer la logique d'affichage pour le duel |
| Un seul fichier `<script>` | ✅ Modules séparés : `game/{questions,scoring,difficulty,badges,leaderboard,audio}.ts`, `components/*.tsx` | testabilité, lisibilité, revue de code plus simple |
| Aucun test | ✅ **Vitest** (41 tests) sur toute la logique pure. Playwright pour 2-3 parcours critiques bout-en-bout : pas encore fait | la logique de score/combo/diversité est justement le genre de code qui casse silencieusement sans tests |
| Pas de lint | ✅ **ESLint (typescript-eslint)**. Prettier + hook pre-commit : pas encore fait | cohérence, éviter les régressions triviales |
| CI: build only | ✅ CI GitHub Actions : `lint` + `test` + `build` (qui inclut `tsc --noEmit`) avant chaque déploiement Pages | voir `.github/workflows/deploy.yml` |
| `localStorage` classement | Toujours `localStorage`, isolé derrière `leaderboard.ts` | permet de brancher un vrai backend plus tard sans toucher au reste du code (cf. Phase 3 mobile) |

## 3. Plan app mobile

### Phase 1 — PWA ✅ faite

Favicon, icônes 192/512/maskable, manifest généré et service worker
(`vite-plugin-pwa`, mode `generateSW`) qui précache tous les assets :
- jouable hors-ligne (le jeu ne dépend d'aucune API réseau),
- installable ("Ajouter à l'écran d'accueil") sur iOS/Android/desktop,
- chargement instantané une fois le premier visit passé (assets servis
  depuis le cache).

Vérifié en local (`vite preview` + inspection du Cache Storage) : les
10 fichiers de l'app (JS, CSS, icônes, manifest) sont bien précachés.

### Phase 2 — App stores via Capacitor

Plutôt qu'une réécriture React Native/Flutter (coûteuse et pas justifiée
tant que l'UI reste un jeu 2D piloté par DOM), envelopper le même
code web avec **Capacitor** :
- réutilise 100% du code existant,
- accès aux API natives utiles ici : haptique sur bonne/mauvaise
  réponse, partage de score, notifications locales ("reviens t'entraîner"),
  stockage natif fiable pour le classement (au lieu du seul `localStorage`),
- publication Play Store / App Store avec le même dépôt.

### Phase 3 (optionnelle) — Classement en ligne

Si le classement multi-appareils/multi-joueurs devient un objectif
(actuellement chaque classement est local à l'appareil), ajouter un
backend minimal (ex. Cloudflare Workers + D1, ou Supabase) derrière
l'interface `leaderboard.ts` déjà isolée à l'étape 2. Non prioritaire
pour le MVP mobile.

## 5. Mode Duel ✅ fait

Téléphone posé à plat en vertical, un joueur à chaque extrémité, assis
face à face. Écran scindé en haut/bas (pas côte à côte — premier essai
côte à côte corrigé après retour utilisateur), même question dupliquée
au milieu (une copie normale, une copie retournée, collées l'une à
l'autre) pour que chaque joueur la lise dans le bon sens, premier qui
clique la bonne réponse marque le point, question suivante. Règles
retenues (validées avec l'utilisateur) :

- **QCM uniquement** — pas de mode clavier en duel, pour éviter d'avoir
  à partager le clavier physique entre deux joueurs (question ouverte
  du §5 initial, tranchée en faveur de la simplicité).
- **Premier à 10 points gagne** (`game/duel.ts` → `DUEL_TARGET_SCORE`) ; depuis, 10, 20, 30 ou 50 au
  choix, et deux autres modes : Time Attack et Combat de multimon (voir le README).
- **Panneau du haut retourné à 180°** (`transform: rotate(180deg)` sur
  tout le panneau du joueur 2, et sur sa copie de la question) pour
  rester lisible à l'endroit depuis sa position, face au joueur 1 —
  c'est l'idée initiale du plan §5, qui avait été écartée à tort en
  implémentant d'abord un côte-à-côte.
- **Mode Solo/Duel choisi dès le lancement** (`ModeSelect.tsx`, nouvel
  écran racine) plutôt que le duel caché en second plan dans l'écran
  Solo — corrigé après retour utilisateur ("le duel est un peu perdu
  dans les menus").
- Pas de combo/diversité/badges/classement en duel — scoring volontairement
  simple (+1 point au premier qui trouve la bonne réponse), cohérent
  avec la demande initiale.

Implémentation :
- `game/duel.ts` (+ tests) : score cible et arbitrage du gagnant, pur et
  testé comme le reste de `game/`.
- `game/questions.ts` réutilisé tel quel (même génération de questions
  que le solo) — confirme que l'extraction en modules mode-agnostiques
  a payé.
- `components/DuelSetup.tsx`, `DuelGame.tsx`, `DuelResults.tsx` +
  `DuelQcmPanel.tsx` (variante de QCM qui accumule les essais faux d'un
  joueur sans bloquer les autres boutons, jusqu'à ce que l'un des deux
  trouve la bonne réponse).
- Arbitrage "premier qui répond" via une ref mutable (`DuelEngine`,
  même pattern que `Game.tsx`) plutôt que du state React/Preact, pour
  éviter un bug de fermeture obsolète (closure stale) si les deux
  joueurs cliquent à quelques millisecondes d'écart.

## 6. Multi en Wi-Fi ✅ fait

Un appareil par joueur, **deux joueurs ou plus** (jusqu'à 10), via
[lan-kit](https://github.com/piascwal/lan-kit) (le socle réseau de Face-Off et
Bandeja) : **sur le même Wi-Fi** (découverte automatique, sans adresse IP) ou
**par Internet** avec un code de salon (`NYXK-4K7P`) ou un lien d'invitation
(`#salon=…`). Aucun serveur à déployer : serveurs MQTT publics pour la mise en
relation (tout est chiffré), puis WebRTC pair à pair, une liaison par invité.

- **Deux parcours séparés** dès l'accueil : « Multi en Wi-Fi » (en premier,
  le mode le plus joué) et « Duel » à deux sur un seul téléphone. En multi,
  chacun saisit son pseudo sur son appareil (obligatoire, pas de « Joueur ») ;
  celui qui crée la partie choisit les tables, voit les joueurs arriver dans
  le salon, règle les handicaps et lance.
- **L'hôte fait autorité** (joueur 0) : il tire les questions et arbitre ; les
  invités n'envoient que leurs bonnes réponses.
- **Arbitrage équitable** (`game/netDuel.ts` → `RoundReferee`) : chacun mesure
  son temps de réaction depuis l'affichage de la question ; le plus petit
  total (réaction + handicap) marque. Sans ça, l'hôte gagnerait toutes les
  égalités. L'arbitre attend tant qu'un autre joueur pourrait encore faire
  mieux (échéance `meilleur total − plus petit handicap des autres + un
  aller-retour`).
- **Handicap** (adultes contre enfants) : de 0,2 s à 10 s, ajouté à chaque
  réponse du joueur. Ajouté plutôt que « boutons bloqués pendant N s » : un
  adulte réfléchirait pendant le blocage et le handicap ne servirait à rien.
- Les règles partent au lancement dans un objet (`NetRules`), pour y ajouter
  des modes sans changer le reste du protocole.
- Chaque message reçu est validé et borné (`parseHostMessage`,
  `parseGuestMessage`, `validateAd`), même chiffré.
- `net/lobby.ts` enveloppe lan-kit, `net/hostRoom.ts` tient le salon de
  l'hôte, `net/useNetDuel.ts` déroule la partie chez l'hôte et chez l'invité.
- Revanche relancée par l'hôte ; un joueur qui part reste grisé au tableau ;
  déconnexion détectée par ping/pong (6 s sur le Wi-Fi, 12 s par Internet).
- Limites connues (celles de lan-kit) : un Wi-Fi « invités » qui isole les
  appareils empêche le mode Wi-Fi (passer par un code) ; 15 à 20 % des
  réseaux bloquent le pair à pair et demanderaient un relais TURN.
- Version du protocole : `NET_DUEL_APP.version` dans `net/lobby.ts` (2), à
  incrémenter à chaque changement incompatible des messages.

## 7. Mode 2048 — tenté puis retiré

Une variante 2048 pour réviser une table (tuiles en expression `4×3`
tant que non fusionnées, résultat `12` une fois fusionnées, plafond
d'affichage à ×10) a été implémentée, testée et déployée, puis
entièrement retirée à la demande de l'utilisateur : "le concept ne
fonctionne pas" en pratique une fois essayé, malgré une conception
qui semblait cohérente sur le papier (tuiles jamais bloquées, chrono
5-10 min, objectif "table maîtrisée"). Code supprimé (`game/game2048.ts`,
`components/Mode2048*.tsx`, CSS associé) plutôt que laissé désactivé,
pour ne pas garder de code mort. À ne pas re-proposer sans revoir le
concept de fond, pas juste les détails d'implémentation.

## 8. Priorisation suggérée

1. ✅ Icône + PWA manifest (fait)
2. ✅ Déploiement GitHub Pages via Actions (fait)
3. ✅ Migration Vite + TS strict + Preact + découpage en modules (fait)
4. ✅ Tests Vitest sur la logique pure + CI qui les fait tourner (fait)
5. ✅ Service worker / PWA installable (fait)
6. ✅ Mode Duel (§5) (fait)
6 bis. ✅ Multi en Wi-Fi à plusieurs via lan-kit (§6) (fait)
7. ❌ Mode 2048 (§7) — tenté, retiré
8. Capacitor + publication stores
9. (optionnel) backend classement en ligne
