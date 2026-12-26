// Une technique = un titre, l'idée en deux phrases, et comment la reconnaître à la table.
// Les chiffres viennent des articles cités dans SOURCES.md.
export const TECHNIQUES = {
  selection: ['Choisir ses mains', 'Les pros couchent environ 8 mains sur 10 avant le flop. Plus il reste de joueurs après toi, plus il faut une bonne main.', 'Sur une table de six : environ 15 % des mains en premier, 30 % juste avant le bouton, 40 % et plus au bouton.'],
  initiative: ['Relancer plutôt que payer', 'Quand personne n’est entré, un pro relance ou se couche. En relançant, tu peux gagner tout de suite, et c’est toi qui mènes le coup ensuite.', 'Taille habituelle : 2,5 fois la grosse blinde, 3 fois depuis la petite blinde.'],
  isolement: ['La relance d’isolement', 'Quelqu’un a juste payé la blinde : c’est souvent une main moyenne. Tu relances pour jouer seul contre lui, avec une meilleure main et la main sur le coup.', 'Taille : ta relance normale, plus une grosse blinde par joueur déjà entré.'],
  potentiel: ['Les mains à potentiel', 'Une petite paire ou deux cartes qui se suivent du même signe ratent souvent le flop. Mais quand elles touchent, elles gagnent de gros pots. Il faut donc les jouer pour pas cher.', 'Une paire devient un brelan au flop environ 1 fois sur 8.'],
  defense: ['Défendre sa grosse blinde', 'Tu as déjà payé une partie et tu parles en dernier : ton prix est meilleur que celui des autres. Tu peux donc voir le flop avec plus de mains.', 'Contre une relance du bouton, on défend beaucoup. Contre un joueur qui parle en premier, très peu.'],
  surrelance: ['La surrelance', 'Relancer une relance, c’est annoncer une main énorme. Avec les toutes meilleures mains, on veut le plus de jetons possible au milieu tout de suite.', 'Taille : 3 fois la relance si tu parles après l’autre, presque 4 fois si tu parles avant.'],
  bloqueur: ['Le bloqueur', 'Tu as un As : il reste donc moins d’As pour les autres, et une paire d’As ou As-Roi en face devient plus rare. C’est la meilleure sorte de main pour surrelancer en bluff.', 'On choisit un As du même signe qu’une petite carte : si on te paie, il peut encore faire couleur ou suite.'],
  continuation: ['La mise de continuation', 'Tu as relancé avant le flop, donc tout le monde te croit fort. Une petite mise suffit souvent à gagner le pot, même sans rien, car l’autre a raté le flop deux fois sur trois.', 'Sur un tableau sans danger : un tiers du pot. Contre plusieurs joueurs ou quelqu’un qui paie tout, on évite.'],
  valeur: ['Miser pour la valeur', 'Tu es sans doute devant : fais payer les mains moins bonnes. Plus le tableau offre de tirages, plus il faut miser gros, pour que tenter sa chance coûte cher.', 'Tableau calme : la moitié du pot. Tableau dangereux : 70 %.'],
  valeurfine: ['La valeur fine', 'Ta main n’est pas énorme, mais des mains moins bonnes peuvent encore payer une petite mise. Les débutants font parole ici et laissent de l’argent sur la table.', 'Mise petite : si l’autre relance fort, tu peux te coucher sans regret.'],
  payeur: ['Contre un joueur qui paie tout', 'Il paie avec des mains faibles, quelle que soit la mise. Alors mise gros quand tu as du jeu, et ne bluffe jamais.', 'C’est l’erreur la plus répandue aux petites tables, et la plus facile à exploiter.'],
  semibluff: ['Le semi-bluff', 'Tu mises avec un tirage. Tu gagnes si l’autre se couche, et tu peux encore toucher ta carte s’il paie.', 'Un tirage couleur au flop arrive environ 35 % du temps avant la fin, une suite par les deux bouts 32 %.'],
  controle: ['Contrôler la taille du pot', 'Petite main, petit pot ; grosse main, gros pot. Avec une main moyenne, miser fait fuir les moins bonnes et garde les meilleures.', 'Fais parole et vois la suite pour pas cher.'],
  cote: ['La cote du pot', 'Compare ce que tu paies au pot final. Si tes chances dépassent ce prix, payer rapporte sur la durée, même en perdant souvent.', 'Mise d’un tiers du pot : il faut 20 %. La moitié : 25 %. Tout le pot : 33 %.'],
  implicite: ['La cote implicite', 'Le prix seul est un peu trop cher. Mais si ta carte arrive, l’autre paiera encore plus : ce gain futur compte aussi.', 'Cela n’a de sens que si vous avez encore beaucoup de jetons tous les deux.'],
  position: ['Jouer hors position', 'Tu parles en premier : tu choisis sans rien savoir. La même main rapporte alors moins, donc on paie moins souvent.', 'Les pros jouent bien plus de mains quand ils parlent en dernier.'],
  engage: ['Être engagé', 'Le pot est déjà gros par rapport aux jetons qui restent. Avec une bonne main, se coucher plus tard serait une erreur : autant mettre le reste maintenant.', 'Repère : quand il te reste à peu près un pot ou moins, on ne fait plus de demi-mesure.'],
  laisser: ['Laisser l’autre bluffer', 'Ta main est très forte et l’autre mise souvent sans rien. Si tu relances, il se couche. Si tu paies seulement, il recommence.', 'À ne pas faire si le tableau est dangereux : là, protège ta main en relançant.'],
  attraper: ['Attraper un bluff', 'Ta main ne bat pas grand-chose, sauf un bluff. Contre quelqu’un qui bluffe beaucoup, ça suffit pour payer.', 'Contre un joueur prudent, la même main se couche.'],
  bluff: ['Le vrai bluff', 'Tu ne peux gagner qu’en faisant coucher l’autre. Ça ne marche que contre quelqu’un qui sait se coucher, et si ton histoire se tient depuis le début du coup.', 'Une mise d’un demi-pot doit réussir 1 fois sur 3 pour être rentable.'],
  gratuit: ['La carte gratuite', 'Ne rien payer pour voir la suite est toujours bon à prendre quand ta main est faible.', 'On ne se couche jamais quand on peut faire parole.'],
};

export const TECHNIQUE_DE = {
  gratuit: 'gratuit', ouvrir: 'initiative', isoler: 'isolement', potentiel: 'potentiel', completer: 'cote', faible: 'selection',
  surrelancer: 'surrelance', bloqueur: 'bloqueur', defendre: 'cote', 'defendre-grosse': 'defense', brelan: 'potentiel',
  'contre-relance': 'selection', 'cher-oui': 'cote', 'cher-non': 'cote', engage: 'engage', valeur: 'valeur', 'valeur-fine': 'valeurfine',
  'valeur-paieur': 'payeur', 'semi-bluff': 'semibluff', continuation: 'continuation', 'bluff-river': 'bluff', moyenne: 'controle',
  attendre: 'gratuit', 'laisser-bluffer': 'laisser', 'relance-valeur': 'valeur', tirage: 'cote', implicite: 'implicite',
  rentable: 'cote', 'attraper-bluff': 'attraper', 'trop-cher': 'cote',
};
