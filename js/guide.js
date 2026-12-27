import { lire, NOMS_RANGS } from './cartes.js';
import { LEXIQUE } from './coach.js';
import { centileType } from './depart.js';
import { BAREME } from './croupier.js';
import { dessinerCarte, lettre } from './cartes-dessin.js';
import { TECHNIQUES } from './techniques.js';

const cartes = (t, sert) => lire(t).map((c, i) => dessinerCarte(c, sert && i < sert ? 'sert' : '')).join('');
const exemple = (...blocs) => `<div class="exemple">${blocs.map(([nom, t]) => `<div><small>${nom}</small><span class="cs">${cartes(t)}</span></div>`).join('')}</div>`;

const COMBIS = [
  ['Quinte flush', '9h 8h 7h 6h 5h', 5, 'Cinq cartes qui se suivent, du même signe. Avec l’As en haut, on dit « royale ».', 'environ 1 main sur 3 200'],
  ['Carré', '8s 8h 8d 8c Kd', 4, 'Quatre cartes de même valeur.', '1 sur 600'],
  ['Full', 'Qs Qh Qd 5c 5h', 5, 'Un brelan et une paire.', '1 sur 38'],
  ['Couleur', 'As Js 8s 6s 3s', 5, 'Cinq cartes du même signe, dans n’importe quel ordre.', '1 sur 33'],
  ['Suite', 'Td 9s 8h 7c 6d', 5, 'Cinq cartes qui se suivent. L’As peut servir de 1 ou venir après le Roi.', '1 sur 22'],
  ['Brelan', '7s 7h 7d Kc 2h', 3, 'Trois cartes de même valeur.', '1 sur 21'],
  ['Deux paires', 'Ks Kh 4d 4c 9s', 4, 'Deux fois deux cartes de même valeur.', '1 sur 4'],
  ['Paire', 'As Ah Jd 8c 5h', 2, 'Deux cartes de même valeur.', 'un peu plus de 4 sur 10'],
  ['Carte haute', 'As Qh 9d 6c 3h', 1, 'Rien du tout : c’est la plus haute carte qui compte.', '1 sur 6'],
];

function grille() {
  let h = '';
  for (let l = 12; l >= 0; l--) for (let c = 12; c >= 0; c--) {
    const haut = Math.max(l, c), bas = Math.min(l, c), assortie = c < l;
    const p = centileType(haut, bas, assortie);
    const n = p <= 0.06 ? 'n1' : p <= 0.2 ? 'n2' : p <= 0.42 ? 'n3' : 'n4';
    h += `<span class="${n}" title="${NOMS_RANGS[haut]} et ${NOMS_RANGS[bas]}${haut === bas ? '' : assortie ? ', même signe' : ', signes différents'}">${haut === 8 && bas === 8 ? '10 10' : lettre(haut) + lettre(bas)}</span>`;
  }
  return `<div class="grille">${h}</div>`;
}

const CHAPITRES = {
  croupier: ['Seul contre le croupier', () => `
    <p>C’est le « Casino Hold’em », le poker des tables avec croupier en direct. Tu ne joues pas contre d’autres joueurs : il n’y a ni relance ni bluff.</p>
    <h4>Une main</h4>
    <ol class="suite"><li>Tu poses une mise de départ, l’ante.</li><li>Le croupier donne deux cartes à chacun, les siennes cachées, puis trois cartes au milieu.</li><li>Tu choisis : abandonner et perdre ton ante, ou suivre en payant deux fois l’ante.</li><li>Deux dernières cartes arrivent au milieu et le croupier montre son jeu. La meilleure main de cinq cartes gagne.</li></ol>
    <h4>Le croupier ne joue pas toujours</h4>
    <p>Il lui faut au moins une paire de 4. Sinon, ton ante est payée et ta mise pour suivre t’est rendue, même si tu n’as rien.</p>
    <h4>Ce que tu gagnes</h4>
    <ul><li>Tu bats le croupier : ta mise pour suivre rapporte autant, et l’ante paie selon ta main.</li><li>Égalité : tu récupères tout.</li><li>Il te bat : tu perds l’ante et ta mise pour suivre.</li></ul>
    <table class="bareme"><caption>Ce que paie l’ante</caption>${BAREME.map(([nom, x]) => `<tr><td>${nom}</td><td>${x} pour 1</td></tr>`).join('')}</table>
    <h4>Quand suivre</h4>
    <p>Plus souvent qu’on ne croit : environ 8 mains sur 10. Abandonner coûte toujours une ante. Suivre n’est une erreur que si la main perd encore plus que ça en moyenne.</p>
    <ul><li>Une paire avec une de tes cartes, ou mieux : tu suis.</li><li>Il te manque une carte pour une couleur ou une suite : tu suis.</li><li>Un Valet, une Dame, un Roi ou un As : tu suis presque toujours, même sans combinaison.</li><li>Rien de tout ça, tes deux cartes à 10 ou moins : tu abandonnes environ 2 fois sur 3.</li></ul>
    <h4>La maison gagne à la longue</h4>
    <p>Même en jouant parfaitement, tu perds environ 2 jetons pour 100 jetons d’ante. C’est vrai aussi, avec de l’argent, sur les sites et dans les casinos. Ici, tu apprends les combinaisons et les probabilités sans rien risquer.</p>`],
  but: ['Le but du jeu', () => `
    <p>Le poker se joue par mains. À chaque main, les joueurs mettent des jetons au milieu : c’est le pot. Un seul joueur le ramasse, sauf égalité.</p>
    <p>Chacun reçoit deux cartes cachées. Cinq cartes communes arrivent ensuite au milieu, face visible. Ta main est la meilleure combinaison de cinq cartes parmi tes deux cartes et les cinq du milieu.</p>
    ${exemple(['Tes cartes', 'Kh 8h'], ['Au milieu', 'Kd 8c 4s Jh 2d'])}
    <p>Ici, tu as deux paires : Rois et 8, avec le Valet comme cinquième carte.</p>
    <h4>Deux façons de gagner</h4>
    <ul><li>À la fin, tu montres la meilleure main.</li><li>Avant la fin, tous les autres abandonnent. Tu gagnes alors sans montrer tes cartes, même avec une main nulle.</li></ul>
    <p style="margin-top:14px">C’est la deuxième façon qui rend le poker intéressant : on ne joue pas seulement ses cartes, on joue aussi ce que les autres croient.</p>`],
  main: ['Une main, étape par étape', () => `
    <p>Une main dure quatre tours au plus. À chaque tour, on parle dans le sens des aiguilles d’une montre.</p>
    <h4>Avant les cartes : les blindes</h4>
    <p>Deux joueurs posent une mise obligatoire, ici 5 et 10 jetons. Le jeton « D » (le bouton) montre qui parle en dernier. Il tourne à chaque main, donc tout le monde paie à son tour.</p>
    <h4>1. Préflop</h4><p>Tu regardes tes deux cartes. Pour rester, il faut payer au moins la grosse blinde (10). Beaucoup de mains s’arrêtent ici, et c’est normal.</p>
    <h4>2. Flop</h4><p>Trois cartes communes arrivent d’un coup. Tu connais maintenant cinq de tes sept cartes : c’est le moment où tu sais si ta main a « pris ».</p>
    ${exemple(['Le flop', 'Qs 7h 7d'])}
    <h4>3. Turn</h4><p>Une quatrième carte commune, puis un nouveau tour de mises.</p>
    <h4>4. River</h4><p>La cinquième et dernière carte. Dernier tour de mises.</p>
    <h4>Abattage</h4><p>S’il reste au moins deux joueurs, ils montrent leurs cartes. La meilleure main prend le pot. En cas d’égalité parfaite, on partage.</p>`],
  combinaisons: ['Les combinaisons', () => `
    <p>De la plus forte à la plus faible. Entre parenthèses, à quelle fréquence tu l’as en allant jusqu’à la dernière carte.</p>
    <ol class="combis">${COMBIS.map(([nom, t, n, texte, freq], i) => `<li><span class="rang">${i + 1}</span><span class="cinq">${cartes(t, n)}</span><div><strong>${nom}</strong> <small style="display:inline">(${freq})</small><small>${texte}</small></div></li>`).join('')}</ol>
    <h4>Et si deux joueurs ont la même ?</h4>
    <p>La plus haute gagne : une paire de Rois bat une paire de 9. Si c’est encore égal, on regarde les cartes d’à côté, appelées kickers.</p>
    ${exemple(['Toi', 'Ah Kd'], ['En face', 'Ac 7s'], ['Au milieu', 'As Jh 8c 5d 2s'])}
    <p>Vous avez tous les deux une paire d’As. Ton Roi bat le Valet du milieu qu’il doit utiliser : tu gagnes.</p>
    <p>Les signes (pique, cœur, carreau, trèfle) n’ont pas de hiérarchie : aucun n’est plus fort qu’un autre.</p>`],
  actions: ['Ce que tu peux faire', () => `
    <p>À ton tour, tu as deux ou trois choix. Ils dépendent d’une question : est-ce que quelqu’un a déjà misé ?</p>
    <h4>Personne n’a misé</h4>
    <ul><li><strong>Parole</strong> : tu passes sans payer et tu restes dans la main.</li><li><strong>Miser</strong> : tu mets des jetons. Les autres doivent réagir.</li></ul>
    <h4>Quelqu’un a misé</h4>
    <ul><li><strong>Se coucher</strong> : tu abandonnes. Tu perds ce que tu as déjà mis, rien de plus.</li><li><strong>Suivre</strong> : tu paies la même chose pour rester.</li><li><strong>Relancer</strong> : tu montes le prix. Les autres doivent payer la différence ou se coucher.</li></ul>
    <h4>Tapis</h4>
    <p>Tu peux toujours mettre tous tes jetons. Si tu en as moins que la mise, tu restes quand même, mais tu ne peux gagner que l’équivalent de ta mise chez chaque joueur. Le reste forme un pot à part, joué entre les autres.</p>
    <h4>Pourquoi miser ?</h4>
    <ul><li>Tu penses avoir la meilleure main : tu fais payer les autres.</li><li>Tu n’as rien, mais tu penses qu’ils vont se coucher : c’est le bluff.</li></ul>
    <p style="margin-top:14px">Si aucune des deux raisons ne tient, fais parole.</p>`],
  decider: ['Comment décider', () => `
    <p>Presque toutes les décisions reviennent à comparer deux nombres : tes chances de gagner et le prix à payer.</p>
    <h4>Le prix</h4>
    <p>Il y a 60 jetons au milieu, et on te demande d’en payer 20. Le pot fera 80. Tu paies donc 20 sur 80, soit 25 %. Si tu gagnes plus d’une fois sur quatre, payer rapporte sur la durée.</p>
    <h4>Tes chances</h4>
    <p>Quand il te manque une carte, compte celles qui t’aident, puis multiplie : par 2 pour la prochaine carte, par 4 au flop si tu vois les deux dernières.</p>
    ${exemple(['Tes cartes', 'Ah 9h'], ['Au milieu', 'Kh 4h 2c'])}
    <p>Il te manque un cœur. Il y en a 13, tu en vois 4 : il en reste 9. Donc environ 18 % à la prochaine carte, et 35 % d’ici la fin.</p>
    <h4>Dans le jeu</h4>
    <p>Avec l’aide, le coach dessine cette comparaison. La barre verte montre tes chances, le trait rouge le prix. Si le vert dépasse le rouge, payer est rentable.</p>
    <h4>Bien jouer et perdre</h4>
    <p>Avec 80 % de chances, tu perds encore une fois sur cinq. Juge ta décision, pas le résultat d’une seule main.</p>`],
  depart: ['Les mains de départ', () => `
    <p>La première erreur d’un débutant est de jouer trop de mains. À une table de six, les bons joueurs en jouent environ une sur quatre.</p>
    ${grille()}
    <p class="legende"><span><i class="n1"></i>Très forte : relance</span><span><i class="n2"></i>Bonne : joue presque toujours</span><span><i class="n3"></i>Jouable si peu de joueurs parlent après toi</span><span><i class="n4"></i>Couche-toi</span></p>
    <p style="margin-top:14px">La diagonale montre les paires. Au-dessus à droite, les deux cartes ont le même signe ; en dessous à gauche, des signes différents.</p>
    <p>À deux joueurs, on peut jouer beaucoup plus de mains : il n’y a qu’une personne à battre.</p>`],
  position: ['La position', () => `
    <p>Parler en dernier est un gros avantage. Tu vois si les autres misent ou passent avant de choisir.</p>
    <ul><li><strong>Au bouton (D)</strong> : tu parles en dernier après le flop. Tu peux jouer plus de mains.</li><li><strong>Dans les premiers</strong> : tu ne sais rien des autres. Garde seulement les bonnes mains.</li><li><strong>Dans les blindes</strong> : tu as déjà payé une partie, mais tu parleras tôt après le flop.</li></ul>`],
  pro: ['Les techniques de pro', () => `
    <p>Le coach se sert de ces techniques et te dit laquelle il applique. Elles sont rangées dans l’ordre où on les apprend.</p>
    ${Object.values(TECHNIQUES).map(([t, x, y]) => `<h4>${t}</h4><p>${x}</p><p class="repere">${y}</p>`).join('')}
    <h4>D’où ça vient</h4>
    <p>D’articles de joueurs et d’écoles de poker (PokerStrategy, Card Player, GTO Wizard, PokerNews). La liste, avec les points où ils ne sont pas d’accord, est dans <a href="https://github.com/ThugJerry/Poker/blob/main/SOURCES.md">les sources</a>.</p>`],
  profils: ['Lire ses adversaires', () => `
    <p>Un pro ne joue pas de la même façon contre tout le monde. Il regarde deux choses : combien de mains l’autre joue, et combien de fois il relance.</p>
    <ul><li><strong>Il joue peu et relance peu</strong> : prudent. Quand il mise, crois-le. Vole-lui ses blindes.</li>
    <li><strong>Il joue beaucoup et paie tout</strong> : ne le bluffe jamais. Mise gros avec tes bonnes mains.</li>
    <li><strong>Il joue beaucoup et relance beaucoup</strong> : agressif. Attends une bonne main et laisse-le miser à ta place.</li>
    <li><strong>Il joue environ une main sur quatre et relance souvent</strong> : solide. Évite les gros pots sans une vraie main.</li></ul>
    <p style="margin-top:14px">Après quelques mains, le panneau « En face » affiche ces chiffres pour chaque joueur.</p>
    <h4>Attention au tilt</h4>
    <p>Le tilt, c’est jouer n’importe comment parce qu’on vient de perdre gros. Tous les joueurs le connaissent. Le remède est simple : revenir aux bonnes mains de départ, ou faire une pause.</p>`],
  erreurs: ['Les erreurs classiques', () => `
    <ol class="suite">
      <li><strong>Jouer toutes les mains.</strong> Se coucher ne coûte rien, ou presque.</li>
      <li><strong>Payer pour voir.</strong> La curiosité coûte plus cher que n’importe quel bluff.</li>
      <li><strong>Payer parce qu’on a déjà beaucoup mis.</strong> Ces jetons sont au pot, plus à toi. Seul compte le prix d’aujourd’hui.</li>
      <li><strong>Se coucher quand c’est gratuit.</strong> Si personne n’a misé, fais parole.</li>
      <li><strong>Bluffer quelqu’un qui paie tout.</strong> Un bluff ne marche que contre un joueur capable de se coucher.</li>
      <li><strong>Faire parole avec une très bonne main.</strong> Mise : les autres paient plus souvent qu’on ne croit.</li>
      <li><strong>Oublier le milieu.</strong> Une paire posée au milieu est à tout le monde.</li>
    </ol>
    <h4>Tes adversaires ici</h4>
    <p>Ils ont chacun un défaut. Nadia joue peu de mains, Marco mise trop, Lucie paie presque tout, Bernard joue correctement, Inès change tout le temps. Apprendre à les reconnaître fait partie du jeu.</p>
    <h4>Les limites du coach</h4>
    <p>Il ne voit pas les cartes des autres. Il estime tes chances en jouant des milliers de fins de main au hasard, avec une idée de ce que chacun peut avoir selon ses mises. C’est une bonne base pour débuter, pas la vérité absolue.</p>`],
  lexique: ['Le lexique', () => `<dl class="lexique">${Object.values(LEXIQUE).sort((a, b) => a[0].localeCompare(b[0], 'fr')).map(([m, t]) => `<dt>${m}</dt><dd>${t}</dd>`).join('')}</dl>`],
};

export function installerGuide(surFermeture) {
  const fenetre = document.getElementById('guide');
  const sommaire = document.getElementById('guide-sommaire');
  const texte = document.getElementById('guide-texte');
  const cles = Object.keys(CHAPITRES);
  sommaire.innerHTML = cles.map((c) => `<button type="button" data-chapitre="${c}">${CHAPITRES[c][0]}</button>`).join('');
  const montrer = (cle) => {
    const suivant = cles[cles.indexOf(cle) + 1];
    texte.innerHTML = `<h3>${CHAPITRES[cle][0]}</h3>${CHAPITRES[cle][1]()}<button type="button" class="suivant" ${suivant ? `data-chapitre="${suivant}">Suite : ${CHAPITRES[suivant][0].toLowerCase()}` : 'data-jouer>Retour à la table'}</button>`;
    texte.scrollTop = 0;
    for (const b of sommaire.children) {
      if (b.dataset.chapitre === cle) { b.setAttribute('aria-current', 'true'); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } else b.removeAttribute('aria-current');
    }
  };
  fenetre.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b?.dataset.chapitre) { montrer(b.dataset.chapitre); texte.focus({ preventScroll: true }); }
    if (b?.hasAttribute('data-jouer')) fenetre.close();
  });
  fenetre.addEventListener('close', surFermeture);
  return (cle) => { if (!fenetre.open) fenetre.showModal(); montrer(cle); };
}
