import { couleur, rang } from './cartes.js';
import { chances } from './chances.js';
import { centile } from './depart.js';
import { categorie, evaluer } from './mains.js';

// Le raisonnement des adversaires, avec un caractère et des erreurs. Celui du coach est dans pro.js.
// large : joue plus (> 1) ou moins (< 1) de mains ; agressif : relance plus ou moins ;
// bluff : probabilité de miser sans rien ; flou : erreur d'appréciation sur ses chances.
// naif : ne tient pas compte des relances des autres, donc paie trop souvent.
export const NEUTRE = { large: 1, agressif: 1, bluff: 0, flou: 0 };
const TOUT = { part: 1, force: 0 };

const arrondi = (x) => Math.max(5, Math.round(x / 5) * 5);

// Combien de joueurs parleront encore après moi avant le flop.
export function resteAParler(p, i) {
  let n = 0;
  for (let k = 1; k < p.joueurs.length; k++) {
    const j = p.joueurs[(i + k) % p.joueurs.length];
    if (p.peutParler(j) && !j.aParle) n++;
  }
  return n;
}

// Cartes qui, au prochain tirage, donnent une suite ou mieux grâce à ma main.
export function tirages(main, tableau) {
  if (tableau.length < 3 || tableau.length > 4) return { total: 0, couleur: 0, suite: 0 };
  const vues = new Set([...main, ...tableau]);
  const ici = categorie(evaluer([...main, ...tableau]));
  const r = { total: 0, couleur: 0, suite: 0 };
  if (ici >= 4) return r;
  for (let c = 0; c < 52; c++) {
    if (vues.has(c)) continue;
    const note = evaluer([...main, ...tableau, c]);
    const cat = categorie(note);
    if (cat < 4 || cat === 6 || cat === 7) continue;
    if (tableau.length === 4 && evaluer([...tableau, c]) === note) continue; // la table seule suffit
    r.total++;
    if (cat === 4) r.suite++; else r.couleur++;
  }
  return r;
}

export function dangers(tableau) {
  const s = [0, 0, 0, 0], r = new Array(13).fill(0);
  for (const c of tableau) { s[couleur(c)]++; r[rang(c)]++; }
  let voisines = 0;
  for (let bas = -1; bas <= 8; bas++) {
    let n = 0;
    for (let k = 0; k < 5; k++) if (r[(bas + k + 13) % 13]) n++;
    voisines = Math.max(voisines, n);
  }
  return { couleur: Math.max(...s), paire: Math.max(...r) >= 2, voisines };
}

export function decider(p, i, profil = NEUTRE, hasard = Math.random, essais = 400) {
  const j = p.joueurs[i];
  const d = p.droits(i);
  const adv = p.enJeu().filter((x) => x !== j);
  const nb = adv.length;
  const effectif = Math.min(d.max, Math.max(...adv.map((x) => x.mise + x.jetons)));
  let eq = chances(j.cartes, p.tableau, adv.map((x) => (profil.naif ? TOUT : x.lecture)), essais, hasard);
  const prix = d.aPayer / (d.pot + d.aPayer);
  const base = { eq, prix, nb, aPayer: d.aPayer, pot: d.pot, droits: d, tour: p.tour };
  eq += (hasard() - 0.5) * profil.flou;

  const passer = (raison) => ({ ...base, type: d.gratuit ? 'parole' : 'coucher', raison });
  const suivre = (raison) => ({ ...base, type: d.gratuit ? 'parole' : 'suivre', raison });
  const relancer = (a, raison) => {
    if (!d.peutRelancer || effectif <= p.miseMax) return suivre(raison);
    let montant = Math.max(arrondi(a), d.min);
    if (montant >= 0.6 * effectif) montant = Math.max(effectif, d.min); // déjà trop engagé pour reculer
    montant = Math.min(montant, d.max);
    return { ...base, type: 'relancer', montant, raison, tapis: montant === d.max };
  };

  if (p.tour === 'preflop') {
    const c = centile(j.cartes[0], j.cartes[1]);
    base.centile = c;
    const bb = p.grosse;
    const derriere = resteAParler(p, i);
    const limps = p.joueurs.filter((x) => x !== j && !x.couche && x.derniere?.type === 'suivre').length;
    base.derriere = derriere;
    base.limps = limps;
    if (p.relances === 0) {
      const ouvre = Math.min(0.75, [0.4, p.joueurs.length === 2 ? 0.6 : 0.45, 0.4, 0.28, 0.21, 0.17][Math.min(derriere, 5)] * profil.large);
      base.seuil = ouvre;
      const vers = bb * (3 + limps);
      if (d.gratuit) return c <= 0.14 * profil.agressif ? relancer(vers + bb, 'ouvrir') : passer('gratuit');
      const relanceIci = limps ? Math.min(ouvre, 0.2 * profil.agressif) : ouvre;
      if (c <= relanceIci && (limps || hasard() < 0.35 + 0.65 * profil.agressif)) return relancer(vers, 'ouvrir');
      if (c <= ouvre) return suivre('entrer');
      if (limps && d.aPayer <= bb / 2 && c <= 0.6) return suivre('completer');
      return passer('faible');
    }
    const cher = d.aPayer > 8 * bb || d.aPayer > 0.35 * j.jetons;
    const trois = (p.relances === 1 ? 0.05 : 0.02) * profil.agressif;
    if (c <= trois) return relancer(p.miseMax * 3, 'surrelancer');
    if (cher) return eq > prix + 0.04 ? suivre('cher-oui') : passer('cher-non');
    const defense = p.relances === 1 ? (i === p.iGrosse ? 0.36 : 0.18) : 0.06;
    base.seuil = Math.min(0.7, defense * profil.large);
    if (c <= base.seuil && eq > prix) return suivre('defendre');
    return passer('contre-relance');
  }

  const t = tirages(j.cartes, p.tableau);
  base.tirages = t;
  const potApres = d.pot + d.aPayer;
  const seuilMise = [0.6, 0.5, 0.43, 0.38, 0.35][Math.min(nb, 5) - 1];
  if (d.gratuit) {
    if (eq >= seuilMise && hasard() < 0.25 + 0.75 * profil.agressif) {
      const risque = dangers(p.tableau);
      const gros = p.tour !== 'river' && (risque.couleur >= 2 || risque.voisines >= 3);
      return relancer(d.pot * (gros ? 0.66 : 0.5), 'valeur');
    }
    if (t.total >= 12 && nb === 1) return relancer(d.pot * 0.5, 'semi-bluff');
    if (hasard() < profil.bluff / nb) return relancer(d.pot * 0.55, 'bluff');
    return passer(eq >= seuilMise - 0.15 ? 'moyenne' : 'attendre');
  }
  const seuilRelance = nb === 1 ? 0.8 : 0.7;
  base.seuilRelance = seuilRelance;
  if (eq >= seuilRelance && hasard() < 0.25 + 0.75 * profil.agressif) return relancer(p.miseMax + 0.75 * potApres, 'valeur');
  const marge = t.total >= 8 ? 0 : 0.03;
  if (eq > prix + marge) return suivre(t.total >= 8 && categorie(evaluer([...j.cartes, ...p.tableau])) <= 1 ? 'tirage' : 'rentable');
  if (hasard() < profil.bluff * 0.25 && nb === 1) return relancer(p.miseMax + 0.75 * potApres, 'bluff');
  return passer('trop-cher');
}
