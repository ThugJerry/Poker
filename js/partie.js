import { melanger, paquet } from './cartes.js';
import { evaluer } from './mains.js';

export const TOURS = ['preflop', 'flop', 'turn', 'river'];

// Une table de Texas Hold'em sans limite. Aucune dépendance à l'affichage.
// Boucle d'usage : demarrer(), puis tant que !finie : si aJouer >= 0, agir(...) ; sinon avancer().
export class Partie {
  constructor(joueurs, { petite = 5, grosse = 10, hasard = Math.random } = {}) {
    this.joueurs = joueurs.map((j) => ({ ...j, jetons: j.jetons, cartes: [], mise: 0, total: 0, couche: true }));
    this.petite = petite;
    this.grosse = grosse;
    this.hasard = hasard;
    this.bouton = Math.floor(hasard() * joueurs.length);
    this.finie = true;
    this.numero = 0;
    this.tableau = [];
    this.aJouer = -1;
  }

  suivant(i, test) {
    const n = this.joueurs.length;
    for (let k = 1; k <= n; k++) {
      const j = (i + k) % n;
      if (test(this.joueurs[j])) return j;
    }
    return -1;
  }

  demarrer(paquetFixe = null) {
    const n = this.joueurs.length;
    this.numero++;
    this.finie = false;
    this.abattage = false;
    this.resultat = null;
    this.tableau = [];
    this.tour = 'preflop';
    this.agresseur = -1; // dernier à avoir relancé avant le flop
    this.relances = 0; // relances avant le flop, sert à lire la force annoncée
    this.jeu = paquetFixe ? [...paquetFixe] : melanger(paquet(), this.hasard);
    for (const j of this.joueurs) {
      Object.assign(j, {
        cartes: [], mise: 0, total: 0, couche: j.jetons <= 0, tapis: false,
        aParle: false, derniere: null, lecture: { part: 1, force: 0 },
      });
    }
    const vivant = (j) => !j.couche;
    if (this.joueurs.filter(vivant).length < 2) throw new Error('Il faut au moins deux joueurs avec des jetons');
    this.bouton = this.suivant(this.bouton, vivant);
    const deux = this.joueurs.filter(vivant).length === 2;
    this.iPetite = deux ? this.bouton : this.suivant(this.bouton, vivant);
    this.iGrosse = this.suivant(this.iPetite, vivant);
    for (let t = 0; t < 2; t++) {
      for (let k = 0, i = this.bouton; k < n; k++) {
        i = (i + 1) % n;
        if (vivant(this.joueurs[i])) this.joueurs[i].cartes.push(this.jeu.pop());
      }
    }
    this.payer(this.joueurs[this.iPetite], this.petite);
    this.payer(this.joueurs[this.iGrosse], this.grosse);
    this.joueurs[this.iPetite].derniere = { type: 'petite', montant: this.joueurs[this.iPetite].mise };
    this.joueurs[this.iGrosse].derniere = { type: 'grosse', montant: this.joueurs[this.iGrosse].mise };
    this.miseMax = this.grosse;
    this.pas = this.grosse; // plus petite relance autorisée
    this.passerLaParole(this.iGrosse);
  }

  payer(j, montant) {
    const m = Math.min(montant, j.jetons);
    j.jetons -= m;
    j.mise += m;
    j.total += m;
    if (j.jetons === 0) j.tapis = true;
    return m;
  }

  get pot() { return this.joueurs.reduce((s, j) => s + j.total, 0); }
  enJeu() { return this.joueurs.filter((j) => !j.couche); }
  peutParler(j) { return !j.couche && !j.tapis; }

  passerLaParole(depuis) {
    const actifs = this.joueurs.filter((j) => this.peutParler(j));
    const enJeu = this.enJeu();
    if (enJeu.length === 1) { this.aJouer = -1; return; }
    if (actifs.length === 1) {
      // Un seul joueur a encore des jetons : il ne parle que s'il doit payer quelque chose.
      const j = actifs[0];
      const autres = Math.max(...enJeu.filter((x) => x !== j).map((x) => x.mise));
      this.aJouer = j.mise < autres ? this.joueurs.indexOf(j) : -1;
      return;
    }
    this.aJouer = this.suivant(depuis, (j) => this.peutParler(j) && (!j.aParle || j.mise < this.miseMax));
  }

  // Ce que le joueur i a le droit de faire.
  droits(i = this.aJouer) {
    const j = this.joueurs[i];
    const aPayer = Math.min(this.miseMax - j.mise, j.jetons);
    const adversaires = this.joueurs.some((x) => x !== j && this.peutParler(x));
    const max = j.mise + j.jetons;
    // Une relance incomplète (tapis court) ne rouvre pas les enchères à qui a déjà parlé.
    const peutRelancer = adversaires && !j.aParle && max > this.miseMax;
    return {
      aPayer,
      gratuit: aPayer === 0,
      peutRelancer,
      min: Math.min(this.miseMax + this.pas, max),
      max,
      pot: this.pot,
    };
  }

  // type : 'coucher' | 'parole' | 'suivre' | 'relancer' ; montant = mise totale du tour après relance.
  agir(type, montant = 0) {
    const i = this.aJouer;
    if (i < 0) throw new Error("Personne n'a la parole");
    const j = this.joueurs[i];
    const d = this.droits(i);
    const premiere = this.miseMax === 0;
    if (type === 'coucher') {
      j.couche = true;
      j.derniere = { type, montant: 0 };
    } else if (type === 'parole') {
      if (!d.gratuit) throw new Error('Parole impossible : il y a une mise à payer');
      j.derniere = { type, montant: 0 };
    } else if (type === 'suivre') {
      if (d.gratuit) throw new Error('Rien à suivre');
      const m = this.payer(j, d.aPayer);
      j.derniere = { type, montant: m, tapis: j.tapis };
      if (this.tour === 'preflop') j.lecture.part = Math.min(j.lecture.part, this.relances === 0 ? 0.6 : this.relances === 1 ? 0.3 : 0.1);
    } else if (type === 'relancer') {
      if (!d.peutRelancer) throw new Error('Relance interdite');
      if (!Number.isInteger(montant) || montant > d.max || (montant < d.min && montant !== d.max)) {
        throw new Error(`Relance à ${montant} hors limites (${d.min} à ${d.max})`);
      }
      this.payer(j, montant - j.mise);
      const hausse = j.mise - this.miseMax;
      if (hausse >= this.pas) {
        this.pas = hausse;
        for (const x of this.joueurs) if (x !== j) x.aParle = false;
      }
      this.miseMax = j.mise;
      j.derniere = { type: premiere ? 'miser' : 'relancer', montant: j.mise, tapis: j.tapis };
      if (this.tour === 'preflop') {
        this.relances++;
        this.agresseur = i;
        j.lecture.part = Math.min(j.lecture.part, [0.28, 0.09, 0.04][Math.min(this.relances, 3) - 1]);
      } else {
        j.lecture.force = Math.min(j.lecture.force + 1, 2);
      }
    } else {
      throw new Error(`Action inconnue : ${type}`);
    }
    j.aParle = true;
    this.passerLaParole(i);
    return { joueur: i, ...j.derniere };
  }

  // Le tour d'enchères est clos : retourne la carte suivante ou termine la main.
  avancer() {
    if (this.finie || this.aJouer >= 0) throw new Error('Il reste des joueurs qui doivent parler');
    this.rendreSurplus();
    const enJeu = this.enJeu();
    if (enJeu.length === 1) return this.terminer(false);
    if (this.tour === 'river') return this.terminer(true);
    if (enJeu.filter((j) => this.peutParler(j)).length <= 1) this.abattage = true; // tapis : cartes sur table
    for (const j of this.joueurs) { j.mise = 0; j.aParle = false; if (!j.couche) j.derniere = null; }
    this.miseMax = 0;
    this.pas = this.grosse;
    this.tour = TOURS[TOURS.indexOf(this.tour) + 1];
    const nb = this.tour === 'flop' ? 3 : 1;
    for (let k = 0; k < nb; k++) this.tableau.push(this.jeu.pop());
    this.passerLaParole(this.bouton);
    return { type: 'tour', tour: this.tour };
  }

  // La part d'une mise que personne n'a pu payer revient à son auteur.
  rendreSurplus() {
    const tries = [...this.joueurs].sort((a, b) => b.total - a.total);
    const surplus = tries[0].total - tries[1].total;
    if (surplus > 0 && !tries[0].couche) {
      tries[0].total -= surplus;
      tries[0].mise = Math.max(0, tries[0].mise - surplus);
      tries[0].jetons += surplus;
      tries[0].tapis = tries[0].jetons === 0;
    }
  }

  pots() {
    const enJeu = this.enJeu();
    const paliers = [...new Set(enJeu.map((j) => j.total))].sort((a, b) => a - b);
    const pots = [];
    let bas = 0;
    paliers.forEach((p, k) => {
      const plafond = k === paliers.length - 1 ? Infinity : p;
      const montant = this.joueurs.reduce((s, j) => s + Math.max(0, Math.min(j.total, plafond) - bas), 0);
      if (montant > 0) pots.push({ montant, pour: enJeu.filter((j) => j.total >= p) });
      bas = p;
    });
    return pots;
  }

  terminer(abattage) {
    this.abattage = abattage;
    const n = this.joueurs.length;
    const ordre = (j) => (this.joueurs.indexOf(j) - this.bouton - 1 + n) % n;
    const notes = new Map();
    if (abattage) for (const j of this.enJeu()) notes.set(j, evaluer([...j.cartes, ...this.tableau]));
    const gains = this.joueurs.map(() => 0);
    const pots = this.pots().map((pot) => {
      let gagnants = pot.pour;
      if (abattage) {
        const top = Math.max(...pot.pour.map((j) => notes.get(j)));
        gagnants = pot.pour.filter((j) => notes.get(j) === top);
      }
      gagnants = [...gagnants].sort((a, b) => ordre(a) - ordre(b));
      const part = Math.floor(pot.montant / gagnants.length);
      let reste = pot.montant - part * gagnants.length; // jeton impair : au premier après le bouton
      for (const g of gagnants) gains[this.joueurs.indexOf(g)] += part + (reste-- > 0 ? 1 : 0);
      return { montant: pot.montant, gagnants: gagnants.map((g) => this.joueurs.indexOf(g)) };
    });
    gains.forEach((g, i) => { this.joueurs[i].jetons += g; });
    this.resultat = {
      abattage, gains, pots,
      total: pots.reduce((s, p) => s + p.montant, 0),
      notes: this.joueurs.map((j) => notes.get(j) ?? null),
    };
    this.finie = true;
    this.aJouer = -1;
    return { type: 'fin', ...this.resultat };
  }
}
