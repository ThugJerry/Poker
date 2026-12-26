// Une carte est un entier de 0 à 51 : rang = c >> 2 (0 = deux, 12 = as), couleur = c & 3.
export const COULEURS = ['pique', 'coeur', 'carreau', 'trefle'];
export const NOMS_COULEURS = ['pique', 'cœur', 'carreau', 'trèfle'];
export const RANGS_FR = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'V', 'D', 'R', 'A'];
export const RANGS_EN = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const NOMS_RANGS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'Valet', 'Dame', 'Roi', 'As'];
const PLURIELS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'Valets', 'Dames', 'Rois', 'As'];

export const rang = (c) => c >> 2;
export const couleur = (c) => c & 3;
export const carte = (r, s) => (r << 2) | s;
export const pluriel = (r) => PLURIELS[r];

// "Ah", "Td", "7c" vers un entier : sert aux tests et au guide.
export function lire(texte) {
  return texte.trim().split(/\s+/).map((t) => {
    const r = '23456789TJQKA'.indexOf(t[0]);
    const s = 'shdc'.indexOf(t[1]);
    if (r < 0 || s < 0) throw new Error(`Carte illisible : ${t}`);
    return carte(r, s);
  });
}

export const nomCarte = (c) => `${NOMS_RANGS[rang(c)]} de ${NOMS_COULEURS[couleur(c)]}`;

// « à l'As », « au Roi », « à la Dame »
export function auRang(r) {
  if (r === 12) return "à l’As";
  if (r === 10) return 'à la Dame';
  return `au ${NOMS_RANGS[r]}`;
}

export const paquet = () => Array.from({ length: 52 }, (_, i) => i);

export function melanger(cartes, hasard = Math.random) {
  for (let i = cartes.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1));
    [cartes[i], cartes[j]] = [cartes[j], cartes[i]];
  }
  return cartes;
}

// Générateur à graine (mulberry32), pour rejouer exactement les mêmes parties dans les tests.
export function hasardGraine(graine) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
