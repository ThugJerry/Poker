import { couleur, COULEURS, nomCarte, rang, RANGS_EN, RANGS_FR } from './cartes.js';

let lettres = RANGS_FR;
export const choisirLettres = (l) => { lettres = l === 'en' ? RANGS_EN : RANGS_FR; };
export const lettre = (r) => lettres[r];

export function dessinerCarte(c, classes = '') {
  if (c === null) return `<div class="carte dos ${classes}" role="img" aria-label="Carte cachée"></div>`;
  if (c === undefined) return '<div class="carte vide" aria-hidden="true"></div>';
  const s = couleur(c);
  return `<div class="carte ${s === 1 || s === 2 ? 'rouge' : ''} ${classes}" role="img" aria-label="${nomCarte(c)}"><b aria-hidden="true">${lettres[rang(c)]}</b><svg aria-hidden="true"><use href="#s-${COULEURS[s]}"/></svg></div>`;
}
