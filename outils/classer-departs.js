// Classe les 169 mains de départ en les jouant contre 1 puis 3 mains au hasard, et écrit js/ordre-departs.js.
import { writeFileSync } from 'node:fs';
import { carte, hasardGraine } from '../js/cartes.js';
import { evaluer } from '../js/mains.js';

const hasard = hasardGraine(20261227);
const R = '23456789TJQKA';
function gain(main, nb, essais) {
  const reste = [];
  for (let c = 0; c < 52; c++) if (!main.includes(c)) reste.push(c);
  let total = 0;
  for (let e = 0; e < essais; e++) {
    const besoin = nb * 2 + 5;
    for (let i = 0; i < besoin; i++) {
      const j = i + Math.floor(hasard() * (50 - i));
      [reste[i], reste[j]] = [reste[j], reste[i]];
    }
    const t = reste.slice(nb * 2, besoin);
    const moi = evaluer([...main, ...t]);
    let eg = 1, perdu = false;
    for (let a = 0; a < nb && !perdu; a++) {
      const v = evaluer([reste[2 * a], reste[2 * a + 1], ...t]);
      if (v > moi) perdu = true; else if (v === moi) eg++;
    }
    if (!perdu) total += 1 / eg;
  }
  return total / essais;
}
const liste = [];
for (let h = 12; h >= 0; h--) for (let b = h; b >= 0; b--) {
  const types = h === b ? [['', carte(h, 0), carte(b, 1)]] : [['s', carte(h, 0), carte(b, 0)], ['o', carte(h, 0), carte(b, 1)]];
  for (const [t, x, y] of types) {
    liste.push([R[h] + R[b] + t, gain([x, y], 1, 30000) + 2 * gain([x, y], 3, 30000)]);
  }
}
liste.sort((a, b) => b[1] - a[1]);
writeFileSync(new URL('../js/ordre-departs.js', import.meta.url),
  `// Produit par outils/classer-departs.js : les 169 mains de départ, de la meilleure à la pire.\nexport const ORDRE = '${liste.map((l) => l[0]).join(' ')}'.split(' ');\n`);
