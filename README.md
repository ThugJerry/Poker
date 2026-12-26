# Tapis

Une table de poker Texas Hold'em pour apprendre en jouant, dans le navigateur. Les jetons sont fictifs : aucun argent, aucun compte, aucune donnée envoyée.

**Jouer : https://thugjerry.github.io/Poker/**

- Une salle en 3D : table, cartes, jetons et cinq joueurs qui réfléchissent, misent et réagissent. Un affichage simple reste disponible dans les réglages.
- 1, 3 ou 5 adversaires, chacun avec son défaut.
- Un mode aide qui dit quoi faire à chaque tour, et pourquoi : la main, les chances de gagner, le prix à payer, les dangers. À chaque conseil, la technique de pro utilisée, avec un repère chiffré.
- Un guide de A à Z : règles, combinaisons, mains de départ, techniques de pro, lecture des adversaires, lexique. Les sources sont dans [SOURCES.md](SOURCES.md).

## Lancer sur son ordinateur

```bash
npm run dev
```

Puis ouvrir http://localhost:4173. Il n'y a rien à installer ni à compiler.

## Vérifier

```bash
npm test
npm run mesure
```

`npm test` contrôle les règles : répartition des 2 598 960 mains de cinq cartes, pots secondaires, et 60 000 mains au hasard sans jeton créé ni perdu. `npm run mesure` calcule ce que gagne un joueur qui suit tous les conseils du coach.

## Organisation

| Fichier | Rôle |
|---|---|
| `js/partie.js` | les règles et le déroulement d'une main |
| `js/mains.js` | la comparaison des combinaisons |
| `js/chances.js` | l'estimation des chances de gagner |
| `js/decision.js` | le raisonnement des adversaires |
| `js/pro.js`, `js/techniques.js` | le raisonnement du coach et les techniques de pro |
| `js/fiches.js` | ce que chaque adversaire a fait depuis le début de la partie |
| `js/coach.js` | les explications en français |
| `js/interface.js`, `js/guide.js` | l'affichage |
| `js/salle/` | la salle en 3D : personnages, décor, cartes et jetons, caméra |
| `js/vendor/` | three.js 0.188 (licence MIT) |
