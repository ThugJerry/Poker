import { NOMS_RANGS, pluriel, rang } from './cartes.js';
import { dangers } from './decision.js';
import { categorie, decrire, evaluer, rangNote } from './mains.js';
import { caractere, deciderPro } from './pro.js';
import { TECHNIQUE_DE, TECHNIQUES } from './techniques.js';

// Les mots entre [[...]] ouvrent leur définition dans l'interface.
export const LEXIQUE = {
  abattage: ['Abattage', "La fin de la main : les joueurs encore en jeu montrent leurs cartes et la meilleure combinaison gagne le pot."],
  ante: ['Ante', "Contre le croupier : la mise que tu poses avant de voir tes cartes. Si tu abandonnes, tu la perds."],
  blindes: ['Blindes', "Deux petites mises obligatoires, posées avant de voir ses cartes. Elles tournent d’un joueur à chaque main. Sans elles, tout le monde attendrait les As."],
  bluff: ['Bluff', "Miser avec une mauvaise main pour que les autres se couchent."],
  bouton: ['Bouton', "Le jeton D (« dealer »). Il tourne à chaque main. Le joueur qui l’a parle en dernier après le flop : c’est la meilleure place, car il voit ce que font les autres."],
  brelan: ['Brelan', 'Trois cartes de même valeur.'],
  coucher: ['Se coucher', "Abandonner la main. Tu ne paies plus rien, mais tu perds ce que tu as déjà mis."],
  couleur: ['Couleur', "Cinq cartes du même signe (cinq cœurs, par exemple)."],
  flop: ['Flop', "Les trois premières cartes communes, posées face visible au milieu."],
  kicker: ['Kicker', "La carte d’à côté, qui départage deux mains égales. Avec As-Roi contre As-7, si un As tombe, les deux ont une paire d’As, mais le Roi bat le 7."],
  miser: ['Miser', "Mettre des jetons en premier dans ce tour. Les autres doivent payer autant, monter ou se coucher."],
  parole: ['Parole', "Passer son tour sans payer, possible si personne n’a misé. En anglais : check."],
  position: ['Position', "Ta place dans l’ordre de parole. Plus tu parles tard, plus tu as d’informations."],
  pot: ['Pot', "Tous les jetons misés dans la main. Le gagnant le ramasse."],
  preflop: ['Préflop', "Le premier tour : chacun a ses deux cartes, rien n’est encore posé au milieu."],
  prix: ['Prix', "Ce que tu dois payer, comparé au pot. Payer 20 pour un pot qui fera 80, c’est 25 % : il suffit de gagner plus d’une fois sur quatre pour que ce soit rentable. En anglais : pot odds."],
  relancer: ['Relancer', "Monter la mise de quelqu’un. Les autres doivent payer la différence, remonter encore ou se coucher."],
  river: ['River', "La cinquième et dernière carte commune."],
  suite: ['Suite', "Cinq cartes qui se suivent, comme 6-7-8-9-10. Le signe n’a pas d’importance."],
  suivre: ['Suivre', "Payer le même montant que la mise en cours pour rester dans la main."],
  tableau: ['Tableau', "Les cartes communes, au milieu. Tout le monde s’en sert."],
  tapis: ['Tapis', "Mettre tous ses jetons d’un coup. En anglais : all-in."],
  tirage: ['Tirage', "Une main incomplète à qui il manque une seule carte pour devenir forte."],
  turn: ['Turn', "La quatrième carte commune."],
  value: ['Miser pour la valeur', "Miser parce qu’on pense être devant, pour que des mains moins bonnes paient."],
};

export const NOMS_TOURS = { preflop: 'Préflop', flop: 'Flop', turn: 'Turn', river: 'River' };

const pc = (x) => `${Math.round(x * 100)} %`;
export const nb = (x) => x.toLocaleString('fr-FR');

function surCombien(x) {
  if (x >= 0.995) return 'à tous les coups';
  if (x >= 0.9) return '9 fois sur 10';
  if (x >= 0.77) return '4 fois sur 5';
  if (x >= 0.71) return '3 fois sur 4';
  if (x >= 0.63) return '2 fois sur 3';
  if (x >= 0.55) return 'un peu plus d’une fois sur deux';
  if (x >= 0.45) return 'environ une fois sur deux';
  if (x >= 0.42) return 'presque une fois sur deux';
  if (x >= 0.37) return 'environ 2 fois sur 5';
  if (x >= 0.29) return 'environ une fois sur trois';
  if (x >= 0.225) return 'environ une fois sur quatre';
  if (x >= 0.18) return 'environ une fois sur cinq';
  if (x >= 0.08) return `environ une fois sur ${Math.round(1 / x)}`;
  return 'très rarement';
}

export function nomDepart([a, b]) {
  const h = Math.max(rang(a), rang(b)), l = Math.min(rang(a), rang(b));
  if (h === l) return `Paire ${h === 12 ? "d’As" : `de ${pluriel(h)}`}`;
  return `${NOMS_RANGS[h]} et ${NOMS_RANGS[l]}${(a & 3) === (b & 3) ? ' du même signe' : ', signes différents'}`;
}

function noteDepart(cartes, c) {
  const h = Math.max(rang(cartes[0]), rang(cartes[1])), l = Math.min(rang(cartes[0]), rang(cartes[1]));
  const meme = (cartes[0] & 3) === (cartes[1] & 3);
  const place = `Elle fait partie des ${Math.max(1, Math.ceil(c * 100))} % de mains de départ les meilleures.`;
  if (c > 0.55) return `Une main faible : ${h === l ? 'petite paire' : `cartes basses ou éloignées${meme ? '' : ', sans signe commun'}`}. Plus de la moitié des mains de départ sont meilleures.`;
  const atouts = [];
  if (h === l) atouts.push('une paire déjà faite avant même le flop');
  else {
    if (l >= 8) atouts.push('deux cartes hautes');
    else if (h === 12) atouts.push('un As');
    if (meme) atouts.push('une chance de [[couleur]]');
    if (h - l === 1) atouts.push('deux cartes qui se suivent');
  }
  return `${place}${atouts.length ? ` Ses atouts : ${atouts.join(', ')}.` : ''}`;
}

// Situe la main par rapport au tableau : une « paire » peut valoir beaucoup ou rien du tout.
export function noteMain(cartes, tableau) {
  const note = evaluer([...cartes, ...tableau]);
  const cat = categorie(note);
  const table = evaluer(tableau);
  const [x, y] = [rang(cartes[0]), rang(cartes[1])];
  const rt = tableau.map(rang).sort((a, b) => b - a);
  if (tableau.length === 5 && table === note) return 'La meilleure main est entièrement au milieu : tout le monde l’a au minimum. Au mieux, tu partages.';
  if (cat === 0) return 'Aucune combinaison pour l’instant, seulement ta carte la plus haute.';
  if (cat === 1) {
    const r = rangNote(note, 0);
    if (x === y && r === x) {
      if (x > rt[0]) return 'Ta paire est plus haute que toutes les cartes du milieu : c’est une bonne main.';
      const dessus = rt.filter((t) => t > x).length;
      return dessus === 1 ? 'Une carte du milieu dépasse ta paire : prudence si quelqu’un mise fort.' : `${dessus} cartes du milieu dépassent ta paire : elle est fragile.`;
    }
    if (x !== r && y !== r) return 'Cette paire est au milieu : tout le monde l’a. Elle ne te donne aucun avantage.';
    const k = x === r ? y : x;
    const force = k >= 9 ? 'forte' : k >= 6 ? 'moyenne' : 'faible';
    if (r === rt[0]) return `Tu as fait la paire la plus haute possible avec le milieu. Ta carte d’à côté (le [[kicker]]) est ${force}.`;
    if (r === rt.at(-1) && tableau.length > 2) return 'C’est la plus petite paire possible avec le milieu : souvent battue.';
    return 'C’est une paire moyenne : quelqu’un avec une carte plus haute du milieu te bat.';
  }
  if (cat === 2) {
    const hauts = [rangNote(note, 0), rangNote(note, 1)];
    const miennes = hauts.filter((r) => r === x || r === y).length;
    if (miennes === 0) return 'Les deux paires sont au milieu : seule ta carte d’à côté peut départager.';
    return miennes === 2 && x !== y ? 'Deux paires faites avec tes deux cartes : une main forte.' : 'Attention : une des deux paires est au milieu, donc tout le monde l’a.';
  }
  if (cat === 3) return x === y ? 'Un [[brelan]] bien caché : personne ne peut le deviner. Très forte main.' : rangNote(note, 0) === x || rangNote(note, 0) === y ? 'Un [[brelan]] : très forte main.' : 'Le [[brelan]] est au milieu : tout le monde l’a. Seules tes cartes à côté comptent.';
  const seule = tableau.length === 5 && categorie(table) === cat;
  return seule ? `Une grande partie de cette main est au milieu : d’autres peuvent avoir mieux.` : 'Une main très forte : le but est maintenant de faire payer les autres.';
}

export function phraseTirages(t, tour) {
  if (!t || t.total < 4) return null;
  const vers = t.couleur && t.suite ? 'une [[couleur]] ou une [[suite]]' : t.couleur ? 'une [[couleur]]' : 'une [[suite]]';
  const restantes = tour === 'flop' ? 47 : 46;
  const une = t.total / restantes;
  const deux = 1 - ((47 - t.total) / 47) * ((46 - t.total) / 46);
  return `Il te manque une carte pour ${vers}. ${t.total} cartes du paquet te la donnent : ${pc(une)} de chances à la prochaine carte${tour === 'flop' ? `, ${pc(deux)} d’ici la fin` : ''}.`;
}

function phrasesDangers(cartes, tableau) {
  if (tableau.length < 3) return [];
  const d = dangers(tableau);
  const cat = categorie(evaluer([...cartes, ...tableau]));
  const l = [];
  if (cat < 5) {
    if (d.couleur >= 4) l.push('Quatre cartes du même signe au milieu : il suffit d’en avoir une pour faire [[couleur]].');
    else if (d.couleur === 3) l.push('Trois cartes du même signe au milieu : quelqu’un a peut-être une [[couleur]].');
  }
  if (cat < 4 && d.voisines >= 4) l.push('Quatre cartes presque à la suite au milieu : une [[suite]] est facile à faire.');
  if (cat < 6 && d.paire) l.push('Il y a une paire au milieu : un [[brelan]] ou un full est possible en face.');
  return l;
}

const OU = {
  preflop: 'Chacun a ses deux cartes. On décide si elles valent le coup de continuer.',
  flop: 'Trois cartes communes sont posées. Tout le monde s’en sert avec ses deux cartes.',
  turn: 'Quatrième carte commune. Il en reste une seule à venir.',
  river: 'Dernière carte. Les mains ne changeront plus : c’est la dernière occasion de miser.',
};

export function verbe(d) {
  switch (d.type) {
    case 'coucher': return 'Te coucher';
    case 'parole': return 'Parole';
    case 'suivre': return d.aPayer >= d.droits.max ? `Suivre à tapis (${nb(d.aPayer)})` : `Suivre ${nb(d.aPayer)}`;
    default: return d.tapis ? `Tapis (${nb(d.montant)})` : `${d.aPayer || d.tour === 'preflop' ? 'Relancer à' : 'Miser'} ${nb(d.montant)}`;
  }
}

function pourquoi(d, p, j) {
  const { eq, prix, aPayer, pot } = d;
  const vs = d.nb > 1 ? `${d.nb} adversaires` : 'un seul adversaire';
  const priceTxt = `Tu paies ${nb(aPayer)} pour un [[pot]] qui fera ${nb(pot + aPayer)}`;
  const payeur = p.joueurs.find((x) => x !== j && !x.couche && caractere(x).paie)?.nom;
  const place = p.joueurs.length === 2 ? 'À deux, on peut jouer plus de 8 mains sur 10, mais pas celle-ci.' : d.derriere >= 3 ? `Il reste ${d.derriere} joueurs à parler après toi : il faut une main plus solide.`
    : d.derriere <= 1 ? 'Presque plus personne ne parle après toi : tu peux jouer un peu plus de mains.' : '';
  switch (d.raison) {
    case 'gratuit': return 'Continuer ne te coûte rien. Regarde le [[flop]] gratuitement : on ne se couche jamais quand c’est gratuit.';
    case 'ouvrir': return `Personne n’est encore entré et ta main est assez bonne pour attaquer. Relance : tu peux gagner tout de suite, ou garder l’avantage pour la suite. ${place}`;
    case 'isoler': return `${d.limps > 1 ? `${d.limps} joueurs ont` : 'Un joueur a'} seulement payé la blinde, ce qui annonce rarement une grosse main. Relance pour le faire payer et pour jouer contre peu de monde.`;
    case 'potentiel': return 'Ta main est faible telle quelle, mais elle peut devenir énorme. Plusieurs joueurs sont entrés : si tu touches, il y aura du monde pour payer.';
    case 'completer': return `Tu as déjà posé une [[blindes|blinde]] : il ne manque que ${nb(aPayer)}. À ce prix, ça vaut le coup de voir le [[flop]].`;
    case 'faible': return `Ta main n’est pas assez bonne. Se coucher ici ne coûte ${j.mise ? `que ta [[blindes|blinde]] (${nb(j.mise)})` : 'rien'}, et les bons joueurs se couchent la plupart du temps. ${place}`;
    case 'surrelancer': return `Tu as une des meilleures mains possibles face à cette relance. Relance encore : tu veux mettre un maximum de jetons pendant que tu es devant.`;
    case 'bloqueur': return 'Ta main n’est pas assez forte pour simplement payer, mais ton As rend les grosses mains plus rares en face. Et ce joueur sait se coucher : surrelance.';
    case 'defendre-grosse': return `Ta grosse blinde est déjà au milieu, donc ton [[prix]] est bon : ${priceTxt.toLowerCase()}. Ta main suffit pour voir le [[flop]].`;
    case 'defendre': return `Quelqu’un a relancé, donc annoncé du jeu. Ta main tient la route et le [[prix]] est correct : ${priceTxt.toLowerCase()}.`;
    case 'brelan': return `Ta petite paire est sans doute derrière. Mais si une troisième carte tombe, tu auras un [[brelan]] que personne ne verra venir. Payer ${nb(aPayer)} reste peu par rapport aux jetons à gagner.`;
    case 'contre-relance': return `Quelqu’un a déjà annoncé une bonne main. La tienne est probablement derrière : attends une meilleure occasion.`;
    case 'cher-oui': return `C’est cher, mais tu devrais gagner ${surCombien(eq)}, et il suffit de ${pc(prix)}. ${priceTxt}.`;
    case 'cher-non': return `C’est trop cher. ${priceTxt} : il faudrait gagner ${pc(prix)} du temps avec une marge, et tu en es à ${pc(eq)}.`;
    case 'valeur': return `Tu es probablement devant contre ${vs}. ${p.tour === 'river'
      ? 'Mise pour que des mains moins bonnes paient. C’est ta dernière occasion de grossir le [[pot]].'
      : d.humide ? 'Le tableau offre des [[tirage|tirages]] : mise assez gros pour que les tenter coûte cher.' : 'Mise pour faire payer ceux qui veulent continuer.'}`;
    case 'valeur-fine': return `Tu es sans doute devant, mais de peu. Une petite mise se fait payer par des mains moins bonnes, sans te mettre en danger.`;
    case 'valeur-paieur': return `Tu es probablement devant, et ${payeur} paie presque tout. Mise gros : chaque jeton de plus vient d’une main moins bonne que la tienne.`;
    case 'relance-valeur': return `Tu gagnes ${surCombien(eq)} : ne te contente pas de payer. Relance pour que les mains moins bonnes mettent plus de jetons.`;
    case 'laisser-bluffer': return `Ta main est énorme, et ${d.miseur} mise souvent sans rien. Si tu relances, il n’y a plus de client. Paie, et laisse venir la mise suivante.`;
    case 'engage': return `Il te reste peu de jetons par rapport au [[pot]], et ta main est bonne : tu gagnes ${surCombien(eq)}. Mets tout maintenant${p.tour === 'river' ? '' : ', avant que quelqu’un ne tire une meilleure carte'}.`;
    case 'continuation': return 'Tu as relancé avant le [[flop]], donc on t’imagine une belle main. Tu n’as rien de solide, mais l’autre non plus la plupart du temps. Une petite mise peut suffire à gagner le [[pot]].';
    case 'bluff-river': return 'Tu ne peux pas gagner en montrant tes cartes. Mais tu as mené le coup depuis le début, et ce joueur sait se coucher. Mise un demi-pot : il suffit que ça marche 1 fois sur 3.';
    case 'semi-bluff': return `Tu n’as pas encore ta combinaison, mais beaucoup de cartes te la donnent. En misant, tu gagnes de deux façons : l’autre se couche, ou ta carte arrive.`;
    case 'moyenne': return 'Ta main est correcte, sans plus. Si tu mises, seules les meilleures mains te paieront. Garde le [[pot]] petit.';
    case 'attendre': return `Tu n’as pas assez pour miser contre ${vs}. ${p.tour === 'river' ? 'Montre tes cartes gratuitement si tout le monde fait pareil.' : 'Prends la prochaine carte gratuitement si tout le monde fait pareil.'}`;
    case 'tirage': return `Tu n’as encore rien de solide, mais beaucoup de cartes peuvent te sauver et le [[prix]] est bon. ${priceTxt} : il faut gagner ${pc(prix)} du temps, tu en es à ${pc(eq)}.`;
    case 'implicite': return `${priceTxt}. C’est un peu cher pour tes ${pc(eq)} de chances, mais si ta carte arrive, l’autre remettra des jetons. Ce gain à venir rend l’appel correct.`;
    case 'attraper-bluff': return `Ta main est modeste, mais ${d.miseur} mise souvent sans rien. ${priceTxt} : il suffit de gagner ${pc(prix)} du temps, et tu en es à ${pc(eq)}.`;
    case 'rentable': return `${priceTxt} : il suffit de gagner ${pc(prix)} du temps, et tu en es à ${pc(eq)}. Sur la durée, payer rapporte.${d.droits.peutRelancer ? ' Relancer serait trop optimiste.' : ''}`;
    case 'trop-cher': return `${priceTxt} : il faudrait gagner ${pc(prix)} du temps avec une petite marge, et tu en es à ${pc(eq)}. ${d.position ? '' : 'En plus, tu parles avant les autres, ce qui rend la suite difficile. '}Ce que tu as déjà mis n’est plus à toi : ne paie pas pour le récupérer.`;
    default: return '';
  }
}

function autres(d) {
  const l = [];
  if (d.type !== 'coucher' && !d.droits.gratuit) l.push(['Te coucher', d.eq > d.prix + 0.1 ? 'Tu abandonnerais un pot que tu as de bonnes chances de gagner.' : 'Ça se défend aussi, la décision est assez proche.']);
  if (d.type !== 'suivre' && !d.droits.gratuit) {
    l.push([`Suivre ${nb(d.aPayer)}`, d.type === 'relancer' ? (['bloqueur', 'ouvrir'].includes(d.raison) ? 'Payer seulement te laisse sans l’initiative, avec une main difficile à jouer.' : 'Possible, mais tu laisses les autres continuer à bas prix.') : d.eq < d.prix ? 'Tu perdrais des jetons sur la durée, même si ça passe parfois.' : 'Le prix seul le permettrait, mais tu devras sans doute payer encore plus aux tours suivants.']);
  }
  if (d.type !== 'parole' && d.droits.gratuit) l.push(['Parole', 'Sans risque, mais tu laisses les autres continuer gratuitement.']);
  if (d.type !== 'relancer' && d.droits.peutRelancer) {
    l.push([d.droits.gratuit && d.tour !== 'preflop' ? 'Miser' : 'Relancer', 'Ce serait un [[bluff]] ou presque : ça ne marche que si tout le monde se couche.'].map((t, i) => (i && ['rentable', 'moyenne', 'defendre', 'defendre-grosse', 'cher-oui', 'attraper-bluff'].includes(d.raison) ? 'Seules les mains meilleures que la tienne resteraient.' : t)));
  }
  return l;
}

export function conseiller(p, i, hasard = Math.random, essais = 3000) {
  const j = p.joueurs[i];
  const d = deciderPro(p, i, hasard, essais);
  const pre = p.tour === 'preflop';
  const serre = !pre && d.aPayer > 0 && Math.abs(d.eq - d.prix) < 0.06;
  return {
    ...d,
    ou: OU[p.tour],
    verbe: verbe(d),
    pourquoi: pourquoi(d, p, j).trim(),
    serre,
    main: pre ? nomDepart(j.cartes) : decrire(evaluer([...j.cartes, ...p.tableau])),
    noteMain: pre ? noteDepart(j.cartes, d.centile) : noteMain(j.cartes, p.tableau),
    tirage: phraseTirages(d.tirages, p.tour),
    dangers: phrasesDangers(j.cartes, p.tableau),
    autres: autres(d),
    technique: TECHNIQUES[TECHNIQUE_DE[d.raison]],
    frequence: surCombien(d.eq),
  };
}
