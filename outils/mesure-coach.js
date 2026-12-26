// Mesure le coach : que gagne quelqu'un qui suit tous ses conseils, face aux adversaires du jeu ?
import { ADVERSAIRES } from '../js/adversaires.js';
import { hasardGraine } from '../js/cartes.js';
import { conseiller } from '../js/coach.js';
import { decider } from '../js/decision.js';
import { Partie } from '../js/partie.js';

const MAINS = Number(process.argv[2] ?? 6000);
const suit = (p, i, g) => conseiller(p, i, g, 300);
const passif = (p, i) => (p.droits(i).gratuit ? { type: 'parole' } : { type: 'suivre' });
const hasardeux = (p, i, g) => {
  const d = p.droits(i), x = g();
  if (d.peutRelancer && x < 0.2) return { type: 'relancer', montant: d.min };
  return d.gratuit ? { type: 'parole' } : { type: x < 0.55 ? 'coucher' : 'suivre' };
};
function mesurer(nom, strategie, nbAdv) {
  const g = hasardGraine(42);
  const p = new Partie([{ nom: 'Toi', jetons: 1000 }, ...ADVERSAIRES.slice(0, nbAdv).map((a) => ({ nom: a.nom, style: a.style, jetons: 1000 }))], { hasard: g });
  let net = 0, carres = 0, couche = 0;
  const par = new Array(nbAdv + 1).fill(0);
  for (let m = 0; m < MAINS; m++) {
    for (const j of p.joueurs) j.jetons = 1000;
    p.demarrer();
    while (!p.finie) {
      if (p.aJouer < 0) { p.avancer(); continue; }
      const i = p.aJouer;
      const a = i === 0 ? strategie(p, i, g) : decider(p, i, ADVERSAIRES[i - 1].profil, g, 120);
      if (a.pourquoi !== undefined && /undefined|NaN|null/.test(JSON.stringify([a.pourquoi, a.main, a.noteMain, a.tirage ?? '', a.dangers, a.autres, a.verbe, a.technique?.length ?? 'undefined']))) throw new Error(JSON.stringify(a));
      if (i === 0 && a.type === 'coucher' && p.tour === 'preflop') couche++;
      p.agir(a.type, a.montant);
    }
    p.joueurs.forEach((j, k) => { par[k] += (j.jetons - 1000) / 10; });
    const r = (p.joueurs[0].jetons - 1000) / 10;
    net += r; carres += r * r;
  }
  const moy = net / MAINS, et = Math.sqrt((carres / MAINS - moy * moy) / MAINS);
  console.log(`${nom.padEnd(18)} ${nbAdv} adv. : ${(moy * 100).toFixed(1).padStart(7)} grosses blindes / 100 mains (± ${(et * 196).toFixed(1)}) ; couché préflop ${(couche / MAINS * 100).toFixed(0)} % ; autres ${ADVERSAIRES.slice(0, nbAdv).map((a, k) => `${a.nom} ${(par[k + 1] / MAINS * 100).toFixed(0)}`).join(', ')}`);
}
for (const n of [1, 3, 5]) {
  mesurer('suit le coach', suit, n);
  mesurer('paie tout', passif, n);
  mesurer('au hasard', hasardeux, n);
}
