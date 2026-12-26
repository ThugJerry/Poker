// Ce qu'on a vu faire à chaque adversaire : la « fiche » que les joueurs en ligne tiennent sur les autres.
export class Fiches {
  constructor() { this.par = new Map(); }

  de(nom) {
    if (!this.par.has(nom)) this.par.set(nom, { mains: 0, jouees: 0, relancees: 0, misesFlop: 0, paieFlop: 0, plieFlop: 0 });
    return this.par.get(nom);
  }

  nouvelleMain(noms) {
    this.vus = new Map(noms.map((n) => [n, { joue: false, relance: false }]));
    for (const n of noms) this.de(n).mains++;
  }

  action(nom, tour, type) {
    const f = this.de(nom), v = this.vus.get(nom);
    const attaque = type === 'relancer' || type === 'miser';
    if (tour === 'preflop') {
      if ((attaque || type === 'suivre') && !v.joue) { v.joue = true; f.jouees++; }
      if (attaque && !v.relance) { v.relance = true; f.relancees++; }
    } else if (attaque) f.misesFlop++;
    else if (type === 'suivre') f.paieFlop++;
    else if (type === 'coucher') f.plieFlop++;
  }

  // Une phrase, ou null tant qu'on n'a pas vu assez de mains pour en dire quelque chose.
  resume(nom) {
    const f = this.de(nom);
    if (f.mains < 8) return null;
    const joue = Math.round((f.jouees / f.mains) * 100), relance = Math.round((f.relancees / f.mains) * 100);
    return `Vu sur ${f.mains} mains : en joue ${joue} %, relance ${relance} %.`;
  }
}
