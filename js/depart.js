import { ORDRE } from './ordre-departs.js';

const R = '23456789TJQKA';
const TABLE = new Float64Array(13 * 13 * 2);

const indice = (h, b, assortie) => (h * 13 + b) * 2 + (assortie ? 1 : 0);

// Centile de chaque main : 0,05 veut dire « parmi les 5 % de mains de départ les meilleures ».
let cumul = 0;
for (const nom of ORDRE) {
  const h = R.indexOf(nom[0]), b = R.indexOf(nom[1]);
  cumul += h === b ? 6 : nom[2] === 's' ? 4 : 12;
  TABLE[indice(h, b, nom[2] === 's')] = cumul / 1326;
}

export function centile(c1, c2) {
  let h = c1 >> 2, b = c2 >> 2;
  if (h < b) { const t = h; h = b; b = t; }
  return TABLE[indice(h, b, h !== b && (c1 & 3) === (c2 & 3))];
}

export const centileType = (h, b, assortie) => TABLE[indice(h, b, assortie)];
