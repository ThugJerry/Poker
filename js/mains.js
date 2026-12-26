import { auRang, NOMS_RANGS, pluriel } from './cartes.js';

export const CATEGORIES = [
  'Carte haute', 'Paire', 'Deux paires', 'Brelan', 'Suite',
  'Couleur', 'Full', 'Carré', 'Quinte flush',
];

const AVEC_ARTICLE = ['une carte haute', 'une paire', 'deux paires', 'un brelan', 'une suite', 'une couleur', 'un full', 'un carré', 'une quinte flush'];

const haut = (m) => 31 - Math.clz32(m);

// Rang de la plus haute carte d'une suite contenue dans le masque, ou -1. L'As compte aussi comme 1.
function suiteDans(masque) {
  const x = (masque << 1) | ((masque >> 12) & 1);
  const y = x & (x >> 1) & (x >> 2) & (x >> 3) & (x >> 4);
  return y ? haut(y) + 3 : -1;
}

// Ajoute les n plus hautes cartes du masque au score, 4 bits par carte à partir de `decalage`.
function hautes(masque, n, decalage) {
  let s = 0;
  while (n-- > 0 && masque) {
    const h = haut(masque);
    s |= h << decalage;
    masque ^= 1 << h;
    decalage -= 4;
  }
  return s;
}

const parCouleur = new Int32Array(4);
const compte = new Int32Array(4);

// Note de la meilleure main de 5 cartes parmi 5 à 7 cartes. Plus grand = meilleur ; égal = partage.
export function evaluer(cartes) {
  parCouleur.fill(0);
  compte.fill(0);
  let un = 0, deux = 0, trois = 0, quatre = 0;
  for (let i = 0; i < cartes.length; i++) {
    const c = cartes[i], b = 1 << (c >> 2), s = c & 3;
    parCouleur[s] |= b;
    compte[s]++;
    if (!(un & b)) un |= b;
    else if (!(deux & b)) deux |= b;
    else if (!(trois & b)) trois |= b;
    else quatre |= b;
  }
  let flush = 0;
  for (let s = 0; s < 4; s++) if (compte[s] >= 5) flush = parCouleur[s];
  if (flush) {
    const q = suiteDans(flush);
    if (q >= 0) return (8 << 20) | (q << 16);
  }
  if (quatre) {
    const h = haut(quatre);
    return (7 << 20) | (h << 16) | hautes(un & ~(1 << h), 1, 12);
  }
  if (trois) {
    const h = haut(trois);
    const reste = deux & ~(1 << h);
    if (reste) return (6 << 20) | (h << 16) | (haut(reste) << 12);
  }
  if (flush) return (5 << 20) | hautes(flush, 5, 16);
  const q = suiteDans(un);
  if (q >= 0) return (4 << 20) | (q << 16);
  if (trois) {
    const h = haut(trois);
    return (3 << 20) | (h << 16) | hautes(un & ~(1 << h), 2, 12);
  }
  if (deux) {
    const h = haut(deux);
    const reste = deux & ~(1 << h);
    if (reste) {
      const b = haut(reste);
      return (2 << 20) | (h << 16) | (b << 12) | hautes(un & ~(1 << h) & ~(1 << b), 1, 8);
    }
    return (1 << 20) | (h << 16) | hautes(un & ~(1 << h), 3, 12);
  }
  return hautes(un, 5, 16);
}

export const categorie = (note) => note >> 20;
export const rangNote = (note, i) => (note >> (16 - 4 * i)) & 15;

// Les 5 cartes exactes qui font la main.
export function cinqMeilleures(cartes) {
  if (cartes.length <= 5) return [...cartes];
  let meilleure = -1, choix = null;
  const n = cartes.length;
  const pris = [];
  const parcourir = (debut) => {
    if (pris.length === 5) {
      const v = evaluer(pris);
      if (v > meilleure) { meilleure = v; choix = [...pris]; }
      return;
    }
    for (let i = debut; i <= n - (5 - pris.length); i++) {
      pris.push(cartes[i]);
      parcourir(i + 1);
      pris.pop();
    }
  };
  parcourir(0);
  return choix;
}

const deRang = (r) => (r === 12 ? "d’As" : `de ${pluriel(r)}`);

export function decrire(note) {
  const a = rangNote(note, 0), b = rangNote(note, 1);
  switch (categorie(note)) {
    case 8: return a === 12 ? 'Quinte flush royale' : `Quinte flush ${auRang(a)}`;
    case 7: return `Carré ${deRang(a)}`;
    case 6: return `Full aux ${pluriel(a)} par les ${pluriel(b)}`;
    case 5: return `Couleur ${auRang(a)}`;
    case 4: return `Suite ${auRang(a)}`;
    case 3: return `Brelan ${deRang(a)}`;
    case 2: return `Deux paires, ${pluriel(a)} et ${pluriel(b)}`;
    case 1: return `Paire ${deRang(a)}`;
    default: return `Carte haute, ${NOMS_RANGS[a]}`;
  }
}

// Pourquoi la note a bat la note b, en une phrase.
export function pourquoiBat(a, b) {
  const ca = categorie(a), cb = categorie(b);
  if (ca !== cb) return `${AVEC_ARTICLE[ca][0].toUpperCase()}${AVEC_ARTICLE[ca].slice(1)} ${ca === 2 ? 'battent' : 'bat'} ${AVEC_ARTICLE[cb]}.`;
  const communes = [1, 1, 2, 1, 1, 1, 2, 1, 1][ca];
  for (let i = 0; i < 5; i++) {
    const ra = rangNote(a, i), rb = rangNote(b, i);
    if (ra === rb) continue;
    if (ca === 0 || ca === 5) return `Même combinaison : la carte la plus haute départage, ${NOMS_RANGS[ra]} contre ${NOMS_RANGS[rb]}.`;
    if (i < communes) return `Même combinaison, mais plus haute : ${NOMS_RANGS[ra]} contre ${NOMS_RANGS[rb]}.`;
    return `Même combinaison : la carte d'à côté (le kicker) départage, ${NOMS_RANGS[ra]} contre ${NOMS_RANGS[rb]}.`;
  }
  return 'Mains identiques : le pot est partagé.';
}
