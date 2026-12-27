import * as THREE from 'three';
import { caisse, construireDemiLune, sabot } from './decor.js';
import { Carte, FORMAT, textureDos } from './objets.js';
import { Personnage } from './personnages.js';

// La table du croupier. Comme pour la table à plusieurs, rien ne se décide ici : on reçoit l'état, on le montre.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ARRIERE = -0.5, AVANT = 0.8;
const L_MILIEU = 0.17, L_CROUPIER = 0.135, L_MOI = 0.176;

export class Duel {
  constructor(salle) { this.salle = salle; this.n = -1; }

  async installer() {
    const { salle } = this;
    await new Promise((r) => setTimeout(r));
    this.camille = salle.croupiere ??= new Personnage('Camille', 3);
    this.camille.groupe.position.set(0, -0.292, ARRIERE - 0.24);
    this.cartes = Array.from({ length: 9 }, () => new Carte());
    [this.moi, this.lui, this.milieu] = [this.cartes.slice(0, 2), this.cartes.slice(2, 4), this.cartes.slice(4)];
    this.sabot = sabot(textureDos());
    this.caisse = caisse(salle.jetons.lots, 0, ARRIERE + 0.1);
    this.objets = [this.camille.groupe, this.sabot, this.caisse, ...this.cartes];
    salle.scene.add(...this.objets);
    salle.calque.innerHTML = '<div class="etiquette croupier3d"></div><div class="etiquette moi3d"></div><div class="etiquette enjeu"></div><div class="etiquette enjeu"></div><div class="etiquette titre3d"></div>';
    [this.dCroupier, this.dMoi, this.dAnte, this.dSuivi, this.dTitre] = salle.calque.children;
    return this;
  }

  partir() {
    this.salle.scene.remove(...this.objets);
    if (this.table) this.salle.scene.remove(this.table);
    this.salle.jetons.vider();
  }

  // Place tout pour un écran large ou haut ; rend les points que la caméra doit garder dans le cadre.
  disposer(forme) {
    const large = forme === 'large';
    if (forme !== this.forme) {
      this.forme = forme;
      if (this.table) this.salle.scene.remove(this.table);
      const x = large ? 0.36 : 0.3;
      this.pAnte = V(-x, 0, 0.42); this.pSuivi = V(x, 0, 0.42);
      this.pMoi = V(0, 0, 0.64); this.pJetons = V(large ? -0.36 : -0.3, 0, 0.625);
      this.pBanque = V(0, 0.03, ARRIERE + 0.1);
      this.zMilieu = 0.085; this.zLui = -0.205;
      this.pSabot = V(large ? 0.42 : 0.38, 0, ARRIERE + 0.14);
      this.sabot.position.copy(this.pSabot).add(V(0.09, 0, 0)); this.sabot.rotation.y = 0.35;
      this.table = construireDemiLune(large ? 0.98 : 0.66, ARRIERE, AVANT, (g) => this.imprimer(g));
      this.salle.scene.add(this.table);
      this.salle.jetons.vider();
      this.n = -1;
      if (this.derniere) this.maj(this.derniere, true);
    }
    const bord = large ? 0.62 : 0.47;
    return [V(0, 0.56, ARRIERE - 0.24), V(-0.2, 0, 0.74), V(0.2, 0, 0.74), V(-bord, 0, 0.3), V(bord, 0, 0.3)];
  }

  // Le dessin du tapis, en mètres.
  imprimer(g) {
    const or = '#d9c48a', clair = '#9fd0ba';
    g.lineWidth = 0.0035; g.strokeStyle = clair;
    const cadre = (x, z, l) => { g.beginPath(); g.roundRect(x - l / 2, z - (l * FORMAT) / 2, l, l * FORMAT, l * 0.1); g.stroke(); };
    for (const k of [-0.5, 0.5]) cadre(k * L_CROUPIER * 1.14, this.zLui, L_CROUPIER * 1.04);
    for (let k = -2; k <= 2; k++) cadre(k * L_MILIEU * 1.08, this.zMilieu, L_MILIEU * 1.03);
    // Les lettres se dessinent en grand puis se réduisent : une police d'un centimètre ne se rend pas bien.
    const ecrire = (t, x, z, taille, couleur) => { g.save(); g.translate(x, z); g.scale(0.001, 0.001); g.fillStyle = couleur; g.font = `700 ${taille * 1000}px Rockwell, "Rockwell Nova", "Roboto Slab", Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, 0); g.restore(); };
    ecrire('Le croupier joue avec une paire de 4 ou mieux', 0, 0.262, 0.036, or);
    g.strokeStyle = or; g.lineWidth = 0.005;
    for (const [p, nom] of [[this.pAnte, 'Ante'], [this.pSuivi, 'Suivre']]) {
      g.beginPath(); g.arc(p.x, p.z, 0.068, 0, 7); g.stroke();
      ecrire(nom, p.x, p.z - 0.096, 0.04, or);
    }
  }

  /* ---------- Mise à jour ---------- */

  // etat : { n, phase, donne, mise, reste, dire, titre, motMoi, motLui, fortes }
  maj(etat, dUnCoup = false) {
    this.derniere = etat;
    if (!this.forme) return;
    const { salle, camille } = this, { jetons } = salle, { donne } = etat;
    const plat = (p, visible, taille, roulis = 0) => salle.plat(p, roulis, visible, taille);

    if (etat.n !== this.n) {
      this.n = etat.n;
      salle.agenda = [];
      this.regle = false; this.surligne = false;
      for (const c of this.cartes) { c.visible = false; c.pose = false; c.cadre.visible = false; c.mFace.color.set('#fff'); c.anim = null; }
      if (donne) {
        const depart = plat(this.pSabot.clone().setY(0.045), false, 0.1, 0.35);
        const servir = (c, valeur, place, delai) => { c.visible = true; c.montrer(valeur); c.pose = true; if (dUnCoup) c.poser(place); else { c.poser(depart); c.aller(place, { delai, duree: 0.46, arc: 0.14 }); } };
        [0, 1].forEach((k) => {
          servir(this.moi[k], donne.moi[k], salle.incline(this.pMoi.clone().add(V((k - 0.5) * 0.186, 0, 0)), 0.92, L_MOI, (0.5 - k) * 0.05), 0.12 + k * 0.42);
          servir(this.lui[k], null, plat(V((k - 0.5) * L_CROUPIER * 1.14, k * 0.002, this.zLui), false, L_CROUPIER), 0.33 + k * 0.42);
        });
        for (let k = 0; k < 3; k++) servir(this.milieu[k], donne.tableau[k], this.placeMilieu(k), 1 + k * 0.16);
        if (!dUnCoup) camille.distribuer(7);
        this.occupee = salle.temps + 1.5;
      }
    }

    if (donne) {
      this.milieu.forEach((c, k) => {
        if (c.pose || donne.tableau[k] === undefined) return;
        c.pose = c.visible = true; c.montrer(donne.tableau[k]);
        if (dUnCoup) { c.poser(this.placeMilieu(k)); return; }
        c.poser(plat(this.pSabot.clone().setY(0.045), false, 0.1, 0.35));
        c.aller(this.placeMilieu(k), { delai: 0.12, duree: 0.5, arc: 0.16 });
        camille.distribuer(1); this.occupee = salle.temps + 0.6;
      });
      if (donne.couche) this.moi.forEach((c, k) => { c.mFace.color.set('#8b8b8b'); if (!c.baissee) { c.baissee = true; c.aller(salle.incline(this.pMoi.clone().add(V((k - 0.5) * 0.17, 0, 0)), 0.12, 0.15), { arc: 0.02 }); } });
      else for (const c of this.moi) c.baissee = false;
      if (donne.ouvert && this.lui[0].valeur === null) {
        if (!dUnCoup) camille.jouer('retourner');
        this.lui.forEach((c, k) => { c.montrer(donne.lui[k]); c.aller(salle.incline(V((k - 0.5) * L_CROUPIER * 1.16, 0, this.zLui + 0.02), 0.42, L_CROUPIER * 1.06), { delai: 0.15 + k * 0.12, duree: 0.45, arc: 0.12 }); });
      }
      if (etat.fortes && !this.surligne) {
        this.surligne = true;
        salle.plusTard(dUnCoup ? 0 : 0.8, () => { for (const c of this.cartes) { const f = etat.fortes.has(c.valeur); c.cadre.visible = f; c.mFace.color.set(f ? '#fff' : '#7d7d7d'); } });
      }
    }

    /* Jetons */
    jetons.places ??= new Map();
    jetons.places.set('banque', this.pBanque.clone());
    const r = donne?.resultat;
    if (etat.phase === 'fin' && r && !this.regle) {
      this.regle = true;
      const tout = () => {
        for (const c of ['ante', 'suivi', 'gain']) { jetons.pile('retour').push(...jetons.pile(c)); jetons.piles.set(c, []); }
        const vers = r.rendu ? 'j' : 'perdu';
        if (vers === 'j') jetons.regler('j', etat.total, this.pJetons, 'retour');
        else { jetons.regler('perdu', donne.ante + donne.suivi, this.pBanque, 'retour'); salle.plusTard(0.8, () => jetons.regler('perdu', 0, this.pBanque)); }
        jetons.piles.set('retour', []); jetons.sale = true;
      };
      if (dUnCoup) jetons.regler('j', etat.total, this.pJetons);
      else {
        salle.plusTard(1.1, () => {
          camille.jouer(r.net > 0 ? 'payer' : r.rendu ? 'retourner' : 'ramasser');
          if (r.net > 0) { jetons.regler('gain', r.net, this.pAnte.clone().add(V(0.13, 0, 0)), 'banque', 0.3); salle.plusTard(1.3, tout); } else salle.plusTard(0.4, tout);
        });
      }
    } else if (etat.phase !== 'fin' || etat.mise) {
      for (const c of ['gain', 'perdu', 'retour']) if (jetons.pile(c).length) { jetons.pile('j').push(...jetons.pile(c)); jetons.piles.set(c, []); }
      const suivi = etat.phase === 'fin' ? 0 : donne?.suivi ?? 0;
      if (!suivi && jetons.pile('suivi').length) { jetons.pile('j').push(...jetons.pile('suivi')); jetons.piles.set('suivi', []); }
      const agenda = salle.agenda; if (etat.phase === 'fin' && agenda.length) salle.agenda = []; // le joueur remise avant la fin du paiement
      jetons.regler('ante', etat.mise, this.pAnte, 'j');
      if (suivi) jetons.regler('suivi', suivi, this.pSuivi, 'j');
      jetons.regler('j', etat.reste, this.pJetons);
    }

    /* Étiquettes */
    const nb = (x) => x.toLocaleString('fr-FR');
    this.dCroupier.innerHTML = `<div class="plaque"><b>Camille</b>${etat.motLui ? ` <span>${etat.motLui}</span>` : ''}</div>${etat.dire ? `<div class="dit mise">${etat.dire}</div>` : ''}`;
    this.dMoi.className = `etiquette moi3d ${etat.phase === 'choix' ? 'actif' : ''}`;
    this.dMoi.innerHTML = `<div class="plaque"><b>Toi</b> <span>${nb(etat.reste)}</span></div>${etat.motMoi ? `<div class="dit">${etat.motMoi}</div>` : ''}`;
    const enCours = etat.phase !== 'fin' || etat.mise > 0;
    this.dAnte.textContent = enCours && etat.mise ? nb(etat.mise) : '';
    this.dSuivi.textContent = etat.phase !== 'fin' && donne?.suivi ? nb(donne.suivi) : '';
    this.dTitre.textContent = etat.titre ?? '';
    this.choix = etat.phase === 'choix' || etat.phase === 'mise';
  }

  placeMilieu(k) { return this.salle.incline(V((k - 2) * L_MILIEU * 1.08, 0, this.zMilieu), 0.16, L_MILIEU); }

  geste(type) { this.camille.jouer(type); }

  animer(dt) {
    const { salle, camille } = this;
    for (const c of this.cartes) c.animer(dt);
    // Elle regarde ses cartes quand elle distribue, sinon surtout toi.
    const t = salle.temps;
    const point = this.occupee > t ? V(0.1, 0, this.zMilieu) : this.choix || Math.sin(t * 0.7) > -0.5 ? salle.camera.position : V(0, 0, this.zLui);
    camille.regard.copy(point).sub(camille.groupe.position);
    camille.animer(dt);
  }

  placerEtiquettes() {
    const { salle } = this;
    const c = salle.lieu(this.dCroupier, this.camille.groupe.position.clone().add(V(0.16, 0.292 + 0.44, 0)), false);
    c.y = Math.max(6, c.y - c.h / 2);
    const m = salle.lieu(this.dMoi, V(0.225, 0.02, 0.66), false);
    m.y -= m.h / 2;
    // Montants à l'extérieur des cercles : à gauche pour l'ante, à droite pour suivre.
    const e = [[this.dAnte, this.pAnte, -1], [this.dSuivi, this.pSuivi, 1]].map(([d, p, cote]) => { const q = salle.lieu(d, p.clone().add(V(cote * 0.082, 0.01, 0)), false); if (cote < 0) q.x = Math.max(4, q.x - q.w); q.y -= q.h / 2; return q; });
    const t = salle.lieu(this.dTitre, V(0, 0.01, 0.25), true); // sur la phrase du tapis, pour ne cacher ni Camille ni les cartes
    t.y -= t.h / 2;
    for (const q of [c, m, t, ...e]) q.d.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px)`;
  }
}
