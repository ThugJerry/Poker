import { rang } from './cartes.js';
import { chances } from './chances.js';
import { dangers, resteAParler, tirages } from './decision.js';
import { centile } from './depart.js';
import { categorie, evaluer } from './mains.js';

// Le raisonnement du coach. Il applique des techniques de joueurs expérimentés ; chiffres et sources
// dans SOURCES.md. Il ne regarde que ce qu'un joueur verrait : ses cartes, la table, les mises, les caractères.

// Ce que le caractère d'un adversaire change quand il mise.
//   part : largeur de ses mains de départ (1 = normale) ; force : ce que vaut sa mise après le flop
//   paie : il paie trop ; plie : il se couche facilement ; bluffe : il mise souvent sans rien
const CARACTERES = {
  prudente: { part: 0.65, force: 1.3, plie: true },
  agressif: { part: 1.4, force: 0.55, bluffe: true },
  curieuse: { part: 1.3, force: 1.3, paie: true },
  solide: { part: 1, force: 1, plie: true },
  imprévisible: { part: 1.4, force: 0.8, bluffe: true },
};
const NEUTRE = { part: 1, force: 1 };
export const caractere = (j) => CARACTERES[j.style] ?? NEUTRE;

const arrondi = (x) => Math.max(5, Math.round(x / 5) * 5);

// Vrai si je parle après tous les adversaires encore en jeu, une fois le flop tombé.
export function enPosition(p, i) {
  const n = p.joueurs.length;
  const ordre = (k) => (k - p.bouton - 1 + n) % n;
  return p.joueurs.every((j, k) => k === i || j.couche || ordre(k) < ordre(i));
}

// Petites paires et cartes assorties qui se suivent : rarement bonnes tout de suite, énormes quand elles touchent.
function aPotentiel([a, b]) {
  const h = Math.max(rang(a), rang(b)), l = Math.min(rang(a), rang(b));
  return h === l || ((a & 3) === (b & 3) && h - l <= 2 && l >= 3);
}
const asBloqueur = ([a, b]) => (a & 3) === (b & 3) && Math.max(rang(a), rang(b)) === 12 && Math.min(rang(a), rang(b)) <= 3;

export function deciderPro(p, i, hasard = Math.random, essais = 3000) {
  const j = p.joueurs[i];
  const d = p.droits(i);
  const adv = p.enJeu().filter((x) => x !== j);
  const nb = adv.length;
  const effectif = Math.min(d.max, Math.max(...adv.map((x) => x.mise + x.jetons)));
  const lectures = adv.map((x) => {
    const c = caractere(x);
    const { part, force } = x.lecture;
    return { part: part >= 1 ? 1 : Math.min(1, part * c.part), force: force * c.force };
  });
  const eq = chances(j.cartes, p.tableau, lectures, essais, hasard);
  const prix = d.aPayer / (d.pot + d.aPayer);
  const position = enPosition(p, i);
  const base = { eq, prix, nb, aPayer: d.aPayer, pot: d.pot, droits: d, tour: p.tour, position };

  const passer = (raison, plus) => ({ ...base, type: d.gratuit ? 'parole' : 'coucher', raison, ...plus });
  const suivre = (raison, plus) => ({ ...base, type: d.gratuit ? 'parole' : 'suivre', raison, ...plus });
  const relancer = (a, raison, plus) => {
    if (!d.peutRelancer || effectif <= p.miseMax) return suivre('rentable', plus);
    let montant = Math.max(arrondi(a), d.min);
    if (montant >= 0.6 * effectif) montant = Math.max(effectif, d.min);
    montant = Math.min(montant, d.max);
    return { ...base, type: 'relancer', montant, raison, tapis: montant === d.max, ...plus };
  };

  /* ---------- Avant le flop ---------- */
  if (p.tour === 'preflop') {
    const c = centile(j.cartes[0], j.cartes[1]);
    const bb = p.grosse;
    const derriere = resteAParler(p, i);
    const limps = p.joueurs.filter((x) => x !== j && !x.couche && x.derniere?.type === 'suivre').length;
    Object.assign(base, { centile: c, derriere, limps });
    const potentiel = aPotentiel(j.cartes);

    if (p.relances === 0) {
      const ouvre = p.joueurs.length === 2 ? 0.85 : [0.36, 0.36, 0.44, 0.28, 0.21, 0.17][Math.min(derriere, 5)];
      base.seuil = ouvre;
      if (d.gratuit) return c <= (limps === 1 ? 0.2 : 0.13) ? relancer(bb * (4 + limps), 'isoler') : passer('gratuit');
      if (!limps) return c <= ouvre ? relancer(bb * (i === p.iPetite ? 3 : 2.5), 'ouvrir') : passer('faible');
      if (c <= Math.min(ouvre, limps === 1 ? 0.24 : 0.14)) return relancer(bb * (3 + limps), 'isoler');
      if (limps >= 2 && potentiel && c <= 0.6) return suivre('potentiel');
      if (d.aPayer <= bb / 2 && c <= 0.55) return suivre('completer');
      return passer('faible');
    }

    const relanceur = p.joueurs[p.agresseur];
    const r = 0.28 * caractere(relanceur).part * (p.agresseur === p.bouton || p.agresseur === p.iPetite ? 1.25 : 1);
    const suiveurs = p.joueurs.filter((x) => x !== j && x !== relanceur && !x.couche && x.mise === p.miseMax).length;
    const taille = p.miseMax * ((position ? 3 : 3.75) + suiveurs);
    const cher = d.aPayer > 8 * bb || d.aPayer > 0.35 * j.jetons;
    if (p.relances === 1) {
      if (c <= r * 0.19) return relancer(taille, 'surrelancer');
      if (cher) return eq > prix + 0.04 ? suivre('cher-oui') : passer('cher-non');
      if (asBloqueur(j.cartes) && caractere(relanceur).plie && !suiveurs && (position || i === p.iGrosse) && effectif > 40 * bb) return relancer(taille, 'bloqueur');
      base.seuil = r * (i === p.iGrosse ? 1.2 : position ? 0.65 : 0.45);
      if (c <= base.seuil && eq > prix + (position ? 0 : 0.02)) return suivre(i === p.iGrosse ? 'defendre-grosse' : 'defendre');
      if (potentiel && rang(j.cartes[0]) === rang(j.cartes[1]) && effectif >= 18 * d.aPayer) return suivre('brelan');
      return passer('contre-relance');
    }
    if (c <= 0.02) return relancer(taille, 'surrelancer');
    if (cher) return eq > prix + 0.04 ? suivre('cher-oui') : passer('cher-non');
    return c <= 0.055 && eq > prix ? suivre('defendre') : passer('contre-relance');
  }

  /* ---------- Après le flop ---------- */
  const t = tirages(j.cartes, p.tableau);
  const risque = dangers(p.tableau);
  const river = p.tour === 'river';
  const sec = risque.couleur <= 1 && risque.voisines <= 2;
  const humide = !river && (risque.couleur >= 2 || risque.voisines >= 3);
  const profondeur = (effectif - j.mise) / (d.pot + d.aPayer);
  const cat = categorie(evaluer([...j.cartes, ...p.tableau]));
  const paieurs = adv.some((x) => caractere(x).paie);
  const plieurs = adv.every((x) => caractere(x).plie);
  Object.assign(base, { tirages: t, sec, humide, profondeur, paieurs });
  const potApres = d.pot + d.aPayer;

  if (d.gratuit) {
    const seuil = [0.6, 0.5, 0.43, 0.38, 0.35][Math.min(nb, 5) - 1] - (paieurs ? 0.04 : 0);
    if (eq >= seuil) {
      if (profondeur <= 1.2) return relancer(effectif, 'engage');
      const fin = eq < seuil + 0.07;
      const part = (paieurs ? 0.8 : humide ? 0.7 : river ? 0.65 : 0.5) + 0.08 * Math.min(nb - 1, 2) - (fin ? 0.2 : 0);
      return relancer(d.pot * part, fin ? 'valeur-fine' : paieurs ? 'valeur-paieur' : 'valeur');
    }
    if (!river && !paieurs && nb === 1 && t.total >= 8) return relancer(d.pot * 0.5, 'semi-bluff');
    const hauteCarte = Math.max(...p.tableau.map(rang)) >= 10;
    if (p.tour === 'flop' && p.agresseur === i && !paieurs && nb === 1 && (sec || hauteCarte) && risque.couleur < 3) return relancer(d.pot * 0.35, 'continuation');
    if (river && nb === 1 && plieurs && eq < 0.25 && p.agresseur === i) return relancer(d.pot * 0.5, 'bluff-river');
    return passer(eq >= seuil - 0.15 ? 'moyenne' : 'attendre');
  }

  const miseur = p.joueurs.reduce((a, x) => (x !== j && !x.couche && x.mise > (a?.mise ?? -1) ? x : a), null);
  const bluffeur = caractere(miseur).bluffe;
  base.miseur = miseur.nom;
  const seuilRelance = nb === 1 ? 0.8 : 0.7;
  if (profondeur <= 1.2 && eq >= 0.62) return relancer(effectif, 'engage');
  if (eq >= seuilRelance) {
    if (bluffeur && !river && !humide && nb === 1 && cat >= 3) return suivre('laisser-bluffer');
    return relancer(p.miseMax + 0.8 * potApres, 'relance-valeur');
  }
  const tirage = !river && t.total >= 8;
  const implicite = tirage && effectif > 8 * d.aPayer;
  const marge = river ? 0.02 : implicite ? -0.03 : tirage ? 0 : position ? 0.02 : 0.05;
  if (eq > prix + marge) {
    if (tirage && cat <= 1) return suivre(eq < prix ? 'implicite' : 'tirage');
    return suivre(bluffeur && cat <= 1 ? 'attraper-bluff' : 'rentable');
  }
  return passer('trop-cher');
}
