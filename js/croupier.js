import { melanger, paquet } from './cartes.js';
import { categorie, evaluer } from './mains.js';

// Le « Casino Hold'em » : une main contre le croupier, sans bluff ni relance.
// On mise l'ante, on voit ses deux cartes et le flop, puis on abandonne l'ante ou on suit pour deux fois l'ante.

// Ce que rapporte l'ante quand on gagne, selon SA main (la mise pour suivre rapporte toujours 1 pour 1).
export const BAREME = [
  ['Quinte flush royale', 100], ['Quinte flush', 20], ['Carré', 10], ['Full', 3], ['Couleur', 2], ['Suite ou moins', 1],
];
export function ligneBareme(note) {
  const c = categorie(note);
  if (c === 8) return ((note >> 16) & 15) === 12 ? 0 : 1;
  return c >= 5 ? 9 - c : 5;
}
export const multiple = (note) => BAREME[ligneBareme(note)][1];

// Le croupier « joue » s'il a au moins une paire de 4.
const PAIRE_DE_4 = (1 << 20) | (2 << 16);
export const croupierJoue = (note) => note >= PAIRE_DE_4;

// Gain net, en nombre d'antes, quand on suit.
export function gainEnSuivant(moi, lui) {
  if (!croupierJoue(lui)) return multiple(moi);
  if (moi > lui) return multiple(moi) + 2;
  return moi === lui ? 0 : -3;
}

export class Donne {
  constructor(ante, hasard = Math.random, cartes = melanger(paquet(), hasard)) {
    this.ante = ante;
    this.moi = [cartes[0], cartes[2]];
    this.lui = [cartes[1], cartes[3]];
    this.toutes = cartes.slice(4, 9);
    this.tableau = this.toutes.slice(0, 3);
    this.suivi = 0;
    this.couche = false;
    this.ouvert = false; // les cartes du croupier sont retournées
    this.resultat = null;
  }

  choisir(suivre) {
    if (this.suivi || this.couche) throw new Error('Choix déjà fait');
    if (suivre) this.suivi = this.ante * 2; else this.couche = true;
  }

  carteSuivante() { this.tableau.push(this.toutes[this.tableau.length]); }

  finir() {
    if (!this.suivi && !this.couche) throw new Error('Il faut choisir avant la fin');
    this.tableau = [...this.toutes];
    this.ouvert = true;
    const moi = evaluer([...this.moi, ...this.toutes]), lui = evaluer([...this.lui, ...this.toutes]);
    const enSuivant = gainEnSuivant(moi, lui) * this.ante;
    const issue = this.couche ? 'couche' : !croupierJoue(lui) ? 'passe' : moi > lui ? 'gagne' : moi === lui ? 'egalite' : 'perd';
    const net = this.couche ? -this.ante : enSuivant;
    // rendu : tout ce qui revient au joueur, mises comprises.
    this.resultat = { issue, net, rendu: net + this.ante + this.suivi, moi, lui, joue: croupierJoue(lui), enSuivant, ligne: ligneBareme(moi) };
    return this.resultat;
  }
}

// Calcul exact : les 1 070 190 fins possibles, avec toutes les cartes que le croupier peut avoir.
export function analyser(moi, flop) {
  const vues = new Set([...moi, ...flop]);
  const reste = paquet().filter((c) => !vues.has(c));
  const a = [...moi, ...flop, 0, 0], b = [0, 0, ...flop, 0, 0];
  let gagne = 0, perd = 0, egal = 0, passe = 0, somme = 0, n = 0;
  for (let i = 0; i < 47; i++) for (let j = i + 1; j < 47; j++) {
    a[5] = b[5] = reste[i]; a[6] = b[6] = reste[j];
    const m = evaluer(a), x = multiple(m);
    for (let k = 0; k < 47; k++) {
      if (k === i || k === j) continue;
      b[0] = reste[k];
      for (let l = k + 1; l < 47; l++) {
        if (l === i || l === j) continue;
        b[1] = reste[l];
        const v = evaluer(b);
        n++;
        if (v < PAIRE_DE_4) { passe++; somme += x; }
        else if (m > v) { gagne++; somme += x + 2; }
        else if (m === v) egal++;
        else { perd++; somme -= 3; }
      }
    }
  }
  return { gagne: gagne / n, perd: perd / n, egal: egal / n, passe: passe / n, moyenne: somme / n, suivre: somme / n > -1, fins: n };
}
