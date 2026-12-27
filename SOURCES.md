# Sources des techniques

Articles lus le 27 décembre 2026. Le coach s'en sert comme points de départ ; les réglages finaux ont été choisis en les mesurant contre les adversaires du jeu (`npm run mesure`).

| Sujet | Ce qui est repris | Source |
|---|---|---|
| Mains jouées selon la place | 13 à 18 % en premier, 20 à 23 % ensuite, 27 à 32 % avant le bouton, 40 à 60 % au bouton, 31 % en petite blinde | [PokerStrategy](https://www.pokerstrategy.com/strategy/bss/no-limit-6-max-preflop-ranges/), [Deuces Cracked](https://www.deucescracked.com/blog/poker-hijack-cutoff-opening-ranges-6max-guide-2026) |
| Taille de relance, joueurs déjà entrés | 2,5 grosses blindes, 3 en petite blinde, plus 1 par joueur entré | [PokerStrategy (fr)](https://www.pokerstrategy.com/fr/strategy/sit-and-go/jeu-preflop-entrer-pot-ouvert/), [VIP-Grinders](https://www.vip-grinders.com/poker-strategy/bet-sizing/) |
| Surrelance | 3 fois en position, 3,5 à 4 fois hors position | [VIP-Grinders](https://www.vip-grinders.com/poker-strategy/bet-sizing/) |
| Bloqueurs | As et Rois pour surrelancer en bluff | [PokerStrategy (fr)](https://www.pokerstrategy.com/fr/strategy/sit-and-go/jeu-preflop-entrer-pot-ouvert/) |
| Mise de continuation | 25 à 33 % du pot sur tableau calme, 66 à 80 % sur tableau à tirages, beaucoup moins à plusieurs | [VIP-Grinders](https://www.vip-grinders.com/poker-strategy/continuation-betting/), [Poker Academy](https://poker.academy/blog/post/continuation-bets-basic-mechanics-and-tips) |
| Joueurs qui paient trop, joueurs agressifs | miser gros sans bluffer ; laisser l'autre bluffer | [Card Player](https://www.cardplayer.com/poker-news/poker-strategy-mistakes-low-stakes-players-exploit-them), [PokerNews](https://www.pokernews.com/strategy/three-strategies-for-beating-soft-low-stakes-cash-games-24625.htm) |
| Tirages | couleur 35 %, suite par les deux bouts 32 %, brelan au flop 12 % | [Casino.org](https://www.casino.org/blog/pro-poker-tips-key-takeaways/) |
| Hors position, on gagne moins que ses chances | marge plus grande avant de payer | [GTO Wizard](https://blog.gtowizard.com/equity-realization/) |

## Où les sources ne sont pas d'accord

- **Nombre de mains à jouer** : [PokerNews](https://www.pokernews.com/strategy/best-poker-opening-ranges-by-position-you-should-use-48828.htm) conseille nettement moins de mains que les autres à toutes les places. Le coach suit les chiffres du milieu.
- **Taille des mises au flop** : un tiers du pot pour les écoles récentes, 50 à 60 % pour l'article de PokerNews de 2016. Le coach mise un tiers sans main faite, la moitié ou plus avec une bonne main.
- Plusieurs de ces sites vendent des formations ou touchent une commission des salles de poker. Leurs chiffres sont à prendre comme des ordres de grandeur.

## Contre le croupier (Casino Hold'em)

- [Wikipedia, Casino hold 'em](https://en.wikipedia.org/wiki/Casino_hold_%27em) : déroulement, barème de l'ante, avantage de la maison (2,16 %), environ 82 % des mains à suivre.
- [Pagat, Casino Hold'em](https://www.pagat.com/banking/holdem.html) : même déroulement, croupier qualifié à partir d'une paire de 4.

Vérifié ici avec `outils/avantage-maison.js`, sur 35 000 donnes et un joueur parfait : la maison garde 2,7 % de l'ante (± 1,1), et 81,7 % des mains sont à suivre. Le même calcul donne les repères du coach. Sans paire ni tirage, avec un Valet ou mieux, on suit environ 19 fois sur 20 ; avec deux cartes à 10 ou moins, on abandonne environ 2 fois sur 3.

## three.js

Affichage 3D : [three.js](https://threejs.org), licence MIT (`js/vendor/LICENSE`). La salle, la table et les personnages sont faits dans le code de ce dépôt.
