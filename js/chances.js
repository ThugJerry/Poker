import { evaluer } from './mains.js';
import { centile } from './depart.js';

// Estime la part du pot que l'on gagne en moyenne, en jouant des milliers de fins de main au hasard.
// adversaires : [{ part, force }]
//   part  = fraction des meilleures mains de départ que ce joueur peut avoir (1 = n'importe quoi)
//   force = nombre de tirages supplémentaires dont on garde le meilleur, quand il a misé après le flop
//           (1,4 veut dire : un, et un deuxième 4 fois sur 10)
export function chances(main, tableau, adversaires, essais = 1500, hasard = Math.random) {
  const vues = new Set([...main, ...tableau]);
  const reste = [];
  for (let c = 0; c < 52; c++) if (!vues.has(c)) reste.push(c);
  const n = reste.length;
  const manque = 5 - tableau.length;
  const sept = new Array(7);
  let total = 0;

  // Place deux cartes tirées au hasard en positions k et k+1.
  const tirerDeux = (k) => {
    for (let i = k; i < k + 2; i++) {
      const j = i + Math.floor(hasard() * (n - i));
      const t = reste[i]; reste[i] = reste[j]; reste[j] = t;
    }
  };
  const tirerMain = (k, part) => {
    for (let essai = 0; essai < 600; essai++) {
      tirerDeux(k);
      if (part >= 1 || centile(reste[k], reste[k + 1]) <= part) return;
    }
  };

  for (let e = 0; e < essais; e++) {
    let k = 0;
    for (const adv of adversaires) {
      tirerMain(k, adv.part);
      if (tableau.length >= 3) {
        const entier = Math.floor(adv.force);
        const tours = entier + (adv.force > entier && hasard() < adv.force - entier ? 1 : 0);
        for (let f = 0; f < tours; f++) {
          const a = reste[k], b = reste[k + 1];
          const avant = evaluer([a, b, ...tableau]);
          tirerMain(k, adv.part);
          if (evaluer([reste[k], reste[k + 1], ...tableau]) < avant) {
            const ia = reste.indexOf(a, k); [reste[k], reste[ia]] = [reste[ia], reste[k]];
            const ib = reste.indexOf(b, k + 1); [reste[k + 1], reste[ib]] = [reste[ib], reste[k + 1]];
          }
        }
      }
      k += 2;
    }
    for (let i = k; i < k + manque; i++) {
      const j = i + Math.floor(hasard() * (n - i));
      const t = reste[i]; reste[i] = reste[j]; reste[j] = t;
    }
    for (let i = 0; i < tableau.length; i++) sept[2 + i] = tableau[i];
    for (let i = 0; i < manque; i++) sept[2 + tableau.length + i] = reste[k + i];
    sept[0] = main[0]; sept[1] = main[1];
    const moi = evaluer(sept);
    let egalites = 1, perdu = false;
    for (let a = 0; a < adversaires.length; a++) {
      sept[0] = reste[2 * a]; sept[1] = reste[2 * a + 1];
      const v = evaluer(sept);
      if (v > moi) { perdu = true; break; }
      if (v === moi) egalites++;
    }
    if (!perdu) total += 1 / egalites;
  }
  return total / essais;
}
