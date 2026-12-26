# Tapis

Une table de poker Texas Hold'em pour apprendre en jouant, dans le navigateur. Les jetons sont fictifs : aucun argent, aucun compte, aucune donnée envoyée.

**Jouer : https://thugjerry.github.io/Poker/**

- 1, 3 ou 5 adversaires, chacun avec son défaut.
- Un mode aide qui dit quoi faire à chaque tour, et pourquoi : la main, les chances de gagner, le prix à payer, les dangers.
- Un guide de A à Z : règles, combinaisons, mains de départ, lexique.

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
| `js/decision.js` | le raisonnement, commun au coach et aux adversaires |
| `js/coach.js` | les explications en français |
| `js/interface.js`, `js/guide.js` | l'affichage |
