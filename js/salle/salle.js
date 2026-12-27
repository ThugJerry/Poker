import * as THREE from 'three';
import { cinqMeilleures } from '../mains.js';
import { chaise, construirePiece, construireTable, environnement } from './decor.js';
import { Carte, FORMAT, Jetons, oublierFaces, texture } from './objets.js';
import { Personnage } from './personnages.js';

// La vue 3D ne décide de rien : on lui donne la partie après chaque action, elle amène les objets à leur place.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rad = (d) => (d * Math.PI) / 180;
const PLACES = {
  large: { 1: [90], 3: [152, 90, 28], 5: [170, 131, 90, 49, 10] },
  haut: { 1: [90], 3: [150, 90, 30], 5: [171, 130, 90, 50, 9] },
};
const calme = matchMedia('(prefers-reduced-motion: reduce)');

export class Salle {
  constructor(zone) {
    this.zone = zone;
    this.toile = zone.querySelector('canvas');
    this.calque = zone.querySelector('.etiquettes');
    this.rendu = new THREE.WebGLRenderer({ canvas: this.toile, antialias: true, powerPreference: 'high-performance' });
    this.rendu.toneMapping = THREE.NeutralToneMapping;
    this.rendu.toneMappingExposure = 0.88;
    this.rendu.shadowMap.enabled = true;
    this.densite = Math.min(devicePixelRatio, 2);
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#120c09');
    this.scene.fog = new THREE.Fog('#160e0a', 4.2, 9);
    this.scene.environment = environnement(this.rendu);
    this.scene.environmentIntensity = 0.5;
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
    this.lumieres();
    this.scene.add(construirePiece());
    this.jetons = new Jetons();
    this.scene.add(this.jetons);
    this.tableau = Array.from({ length: 5 }, () => this.nouvelleCarte());
    this.bouton = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.011, 40), [0, 1, 1].map((k) => new THREE.MeshStandardMaterial({ roughness: 0.4, color: k ? '#fff' : '#d9d4c6', map: k ? texture(128, 128, (g) => { g.fillStyle = '#fbf8ef'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#17211d'; g.font = '700 84px Rockwell, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('D', 64, 70); }) : null })));
    this.bouton.castShadow = true;
    this.scene.add(this.bouton);
    this.gens = new Map();
    this.sieges = [];
    this.agenda = [];
    this.temps = 0;
    this.souris = { x: 0, y: 0, cx: 0, cy: 0 };
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { this.souris.x = (e.clientX / innerWidth) * 2 - 1; this.souris.y = (e.clientY / innerHeight) * 2 - 1; } });
    new ResizeObserver(() => this.cadrer()).observe(zone);
    this.horloge = performance.now();
    this.lent = 0;
    this.rendu.setAnimationLoop(() => this.image());
  }

  lumieres() {
    this.scene.add(new THREE.HemisphereLight('#ffe9d2', '#3b2a20', 0.55));
    const lampe = new THREE.SpotLight('#ffecd2', 36, 7, 1.02, 0.75, 1.7);
    lampe.position.set(0.15, 2.35, 0.25); lampe.target.position.set(0, 0, -0.25);
    lampe.castShadow = true; lampe.shadow.mapSize.setScalar(innerWidth < 800 ? 1024 : 2048);
    lampe.shadow.camera.near = 0.8; lampe.shadow.camera.far = 4.5; lampe.shadow.bias = -0.0003; lampe.shadow.normalBias = 0.012; lampe.shadow.radius = 5;
    // Lumière douce venant du côté du joueur : elle éclaire les visages sans ajouter d'ombre.
    const face = new THREE.DirectionalLight('#ffe6cb', 1.15); face.position.set(0.8, 1.5, 3);
    const contre = new THREE.DirectionalLight('#8fb6ff', 1.3); contre.position.set(-2.4, 1.9, -2.6);
    const bar = new THREE.PointLight('#ff9d4a', 5, 4, 1.8); bar.position.set(0, 0.95, -2.35);
    this.scene.add(lampe, lampe.target, face, contre, bar);
  }

  nouvelleCarte() { const c = new Carte(); this.scene.add(c); return c; }

  /* ---------- Installation ---------- */

  // Une installation à la fois : deux appels rapprochés sculpteraient deux fois la même personne.
  installer(noms) { return (this.chantier = (this.chantier ?? Promise.resolve()).catch(() => {}).then(() => this.asseoir(noms))); }

  // La table du croupier prend la salle à la place de la table à plusieurs.
  inviter() {
    return (this.chantier = (this.chantier ?? Promise.resolve()).catch(() => {}).then(async () => {
      if (this.jeu) return;
      const { Duel } = await import('./duel.js');
      this.agenda = [];
      for (const p of this.gens.values()) this.scene.remove(p.groupe);
      for (const s of this.sieges) for (const c of s.cartes) this.scene.remove(c);
      this.sieges = []; this.derniere = null; this.boutonPose = false;
      this.scene.remove(this.bouton);
      if (this.table) this.scene.remove(this.table);
      for (const c of this.tableau) { c.visible = false; c.pose = false; }
      this.jetons.vider();
      this.jeu = await new Duel(this).installer();
      this.forme = null;
      this.cadrer();
    }));
  }

  async asseoir(noms) {
    if (this.jeu) { this.jeu.partir(); this.jeu = null; this.scene.add(this.bouton); }
    this.agenda = [];
    for (const nom of noms) {
      if (!this.gens.has(nom)) {
        await new Promise((r) => setTimeout(r)); // laisse la page respirer entre deux sculptures
        const p = new Personnage(nom, this.gens.size + 1);
        p.groupe.add(chaise());
        this.gens.set(nom, p);
      }
    }
    for (const [nom, p] of this.gens) if (!noms.includes(nom)) this.scene.remove(p.groupe);
    for (const s of this.sieges) for (const c of s.cartes) this.scene.remove(c);
    this.sieges = [null, ...noms].map((nom) => {
      const perso = nom && this.gens.get(nom);
      if (perso) this.scene.add(perso.groupe);
      return { nom, perso, cartes: [this.nouvelleCarte(), this.nouvelleCarte()] };
    });
    this.jetons.vider();
    this.numero = -1;
    this.calque.innerHTML = `${noms.map((n) => `<div class="etiquette" data-nom="${n}"></div>`).join('')}<div class="etiquette pot3d"></div><div class="etiquette moi3d"></div>`;
    this.divs = [...this.calque.children];
    this.forme = null;
    this.cadrer();
  }

  // Place la table, les chaises et la caméra pour que tout tienne, quelle que soit la fenêtre.
  cadrer() {
    const l = this.zone.clientWidth, h = this.zone.clientHeight;
    if (!l || !h || !(this.sieges.length || this.jeu)) return;
    this.rendu.setPixelRatio(this.densite);
    this.rendu.setSize(l, h, false);
    const forme = l / h > 0.95 ? 'large' : 'haut';
    if (this.jeu) { this.viser(this.jeu.disposer(forme), rad(forme === 'large' ? 31 : 46), forme); return; }
    const cle = `${forme}${this.sieges.length}`;
    if (cle !== this.forme) {
      this.forme = cle;
      const nb = this.sieges.length - 1;
      [this.a, this.b] = forme === 'large' ? [nb === 5 ? 1.24 : 1.08, 0.8] : [0.64, nb === 5 ? 0.98 : 0.86];
      if (this.table) this.scene.remove(this.table);
      this.table = construireTable(this.a, this.b);
      this.scene.add(this.table);
      const angles = PLACES[forme][nb];
      this.sieges.forEach((s, i) => {
        const o = i ? rad(angles[i - 1]) : rad(-90);
        const bord = V(Math.cos(o) * this.a, 0, -Math.sin(o) * this.b);
        const n = V(Math.cos(o) / this.a, 0, -Math.sin(o) / this.b).normalize();
        // Regarde entre la normale du bord et le centre : la table reste au milieu des regards.
        const dedans = n.clone().negate().lerp(bord.clone().negate().normalize(), 0.35).normalize();
        const cote = V(-dedans.z, 0, dedans.x);
        const vers = (d, c = 0, y = 0) => bord.clone().addScaledVector(dedans, d).addScaledVector(cote, c).setY(y);
        Object.assign(s, { bord, dedans, lacet: Math.atan2(dedans.x, dedans.z) });
        if (i) {
          s.perso.groupe.position.copy(bord).addScaledVector(dedans, -0.29).setY(-0.292);
          s.perso.groupe.rotation.y = s.lacet;
          s.pCartes = vers(0.29, 0.005); s.pMise = vers(forme === 'large' ? 0.47 : 0.45, nb === 5 && Math.abs(bord.x) > 0.4 ? 0 : 0.17); s.pJetons = vers(0.2, -0.21); s.pBouton = vers(0.33, 0.21);
        } else {
          s.pCartes = V(0, 0, this.b - 0.13); s.pMise = V(-0.3, 0, this.b - 0.36); s.pJetons = V(-0.36, 0, this.b - 0.13); s.pBouton = V(-0.24, 0, this.b - 0.2);
        }
      });
      this.pPot = V(0, 0, forme === 'large' ? -0.27 : -0.13);
      this.zTableau = forme === 'large' ? 0.02 : 0.19;
      this.lTableau = forme === 'large' ? 0.182 : 0.172;
      if (this.derniere) { this.numero = -1; this.maj(...this.derniere); }
    }

    const points = [V(-0.2, 0, this.b + 0.05), V(0.2, 0, this.b + 0.05)];
    for (const s of this.sieges.slice(1)) { const g = s.perso.groupe.position; const c = V(-s.dedans.z, 0, s.dedans.x); points.push(g.clone().setY(s.nom === 'Inès' ? 0.92 : 0.8), g.clone().addScaledVector(c, 0.12).setY(0.5), g.clone().addScaledVector(c, -0.12).setY(0.5)); }
    this.viser(points, rad(forme === 'large' ? 28 : 44), forme);
  }

  // Recule la caméra jusqu'à ce que tous les points tiennent dans le cadre, au-dessus des boutons.
  viser(points, pente, forme) {
    const l = this.zone.clientWidth, h = this.zone.clientHeight;
    const reserve = Number(getComputedStyle(this.zone).getPropertyValue('--reserve')) || 150;
    const bas = -1 + (2 * reserve) / h, haut = 1 - (2 * (h < 420 ? 48 : forme === 'large' ? 66 : 74)) / h;
    const axe = V(0, Math.sin(pente), Math.cos(pente));
    this.camera.aspect = l / h;
    const cible = V(0, 0.2, -0.2);
    const mesure = (d) => {
      this.camera.position.copy(cible).addScaledVector(axe, d);
      this.camera.lookAt(cible); this.camera.updateMatrixWorld(); this.camera.updateProjectionMatrix();
      let x = 0, y0 = 9, y1 = -9;
      for (const q of points) { const s = q.clone().project(this.camera); x = Math.max(x, Math.abs(s.x)); y0 = Math.min(y0, s.y); y1 = Math.max(y1, s.y); }
      return { x, y0, y1 };
    };
    let d = 3;
    for (let tour = 0; tour < 6; tour++) {
      let min = 1, max = 12;
      for (let k = 0; k < 18; k++) { d = (min + max) / 2; const m = mesure(d); if (m.x < 0.95 && m.y1 - m.y0 < haut - bas) max = d; else min = d; }
      const m = mesure(max); d = max;
      const ecart = (m.y0 + m.y1) / 2 - (bas + haut) / 2;
      cible.addScaledVector(V(0, Math.cos(pente), -Math.sin(pente)), ecart * d * Math.tan(rad(this.camera.fov / 2)));
    }
    mesure(d);
    this.scene.fog.near = d * 1.25; this.scene.fog.far = d * 1.25 + 5;
    this.vue = { pos: this.camera.position.clone(), cible };
  }

  /* ---------- Mise à jour ---------- */

  plusTard(delai, faire) { this.agenda.push({ t: this.temps + delai, faire }); }

  plat(pos, lacet, visible, taille) { return { pos: pos.clone().setY(pos.y + 0.004), rot: new THREE.Euler(visible ? -Math.PI / 2 : Math.PI / 2, 0, visible ? lacet : -lacet, 'YXZ'), taille }; }
  // Carte inclinée vers la caméra, posée sur son bord bas.
  incline(pos, angle, taille, roulis = 0) { return { pos: pos.clone().setY((Math.sin(angle) * taille * FORMAT) / 2 + 0.005), rot: new THREE.Euler(-Math.PI / 2 + angle, 0, roulis, 'YXZ'), taille }; }

  maj(p, titre) {
    if (this.jeu) return;
    this.derniere = [p, titre];
    if (!this.sieges.length || !this.forme || this.sieges.length !== p.joueurs.length) return;
    const neuve = p.numero !== this.numero;
    const fin = p.finie ? p.resultat : null;
    const n = p.joueurs.length;
    if (neuve) {
      this.numero = p.numero; this.agenda = []; this.finVue = false; this.jetons.piles.delete('pot');
      for (const s of this.sieges) { s.etat = null; s.perso?.reflechir(false); if (s.perso) { s.perso.finPenche = 0; s.perso.pencheBut = s.perso.def.penche; } }
      this.tableau.forEach((c) => { c.visible = false; c.pose = false; c.cadre.visible = false; c.mFace.color.set('#fff'); });
    }

    /* Cartes des joueurs */
    const donneur = this.sieges[p.bouton].pBouton.clone().setY(0.03);
    p.joueurs.forEach((j, i) => {
      const s = this.sieges[i];
      const etat = !j.cartes.length ? 'vide' : j.couche ? 'couche' : i === 0 || p.abattage ? 'visible' : 'cache';
      if (etat === s.etat) return;
      const avant = s.etat; s.etat = etat;
      s.cartes.forEach((c, k) => {
        c.cadre.visible = false; c.mFace.color.set('#fff');
        if (etat === 'vide') { c.visible = false; return; }
        const delai = neuve ? (k * n + ((i - p.bouton - 1 + n) % n)) * 0.075 : 0;
        if (neuve) { c.visible = true; c.montrer(i === 0 ? j.cartes[k] : null); c.poser(this.plat(donneur, 0, false, 0.1)); }
        if (i === 0) {
          if (etat === 'couche') { c.mFace.color.set('#8b8b8b'); c.aller(this.incline(s.pCartes.clone().add(V((k - 0.5) * 0.17, 0, 0.02)), 0.12, 0.15), { arc: 0.02 }); }
          else c.aller(this.incline(s.pCartes.clone().add(V((k - 0.5) * 0.186, 0, 0)), 0.92, 0.176, (0.5 - k) * 0.05), { delai, arc: 0.18 });
          return;
        }
        const cote = V(-s.dedans.z, 0, s.dedans.x);
        const place = s.pCartes.clone().addScaledVector(cote, (k - 0.5) * 0.085);
        if (etat === 'cache') c.aller(this.plat(place.setY(k * 0.002), s.lacet + (k - 0.5) * 0.16, false, 0.082), { delai });
        else if (etat === 'visible') { c.montrer(j.cartes[k]); c.visible = true; c.aller(this.incline(s.pCartes.clone().add(V((k - 0.5) * 0.128, 0, 0.03)), 0.8, 0.122), { delai: k * 0.1, duree: 0.5, arc: 0.14 }); }
        else if (avant === null) c.visible = false;
        else c.aller({ ...this.plat(V(0.05 * i - 0.1, 0.01, -0.24), i + k, false, 0.03) }, { delai: 0.15 + k * 0.04, duree: 0.45, fin: () => { c.visible = false; } });
      });
    });

    /* Cartes du milieu */
    let rangNeuf = 0;
    this.tableau.forEach((c, k) => {
      const v = p.tableau[k];
      if (v === undefined || c.pose) return;
      c.pose = true; c.visible = true; c.montrer(v);
      c.poser(this.plat(donneur, 0, false, 0.1));
      c.aller(this.incline(V((k - 2) * this.lTableau * 1.08, 0, this.zTableau), 0.2, this.lTableau), { delai: rangNeuf++ * 0.14, duree: 0.5, arc: 0.16 });
    });

    /* Bouton du donneur */
    this.butBouton = this.sieges[p.bouton].pBouton.clone().setY(0.0065);
    if (!this.boutonPose) { this.bouton.position.copy(this.butBouton); this.boutonPose = true; }

    /* Jetons */
    const mises = p.joueurs.reduce((t, j) => t + j.mise, 0);
    if (!fin) {
      p.joueurs.forEach((j, i) => { const s = this.sieges[i]; if (j.mise) this.jetons.regler(`m${i}`, j.mise, s.pMise, `j${i}`, i && !neuve ? 0.42 : 0); });
      const pot = p.pot - mises;
      p.joueurs.forEach((j, i) => { if (!j.mise && this.jetons.pile(`m${i}`).length) { this.jetons.pile('pot').push(...this.jetons.pile(`m${i}`)); this.jetons.piles.set(`m${i}`, []); } });
      this.jetons.regler('pot', pot, this.pPot);
      p.joueurs.forEach((j, i) => this.jetons.regler(`j${i}`, j.jetons, this.sieges[i].pJetons));
    } else if (!this.finVue) {
      this.finVue = true;
      p.joueurs.forEach((j, i) => { this.jetons.pile('pot').push(...this.jetons.pile(`m${i}`)); this.jetons.piles.set(`m${i}`, []); });
      this.jetons.regler('pot', fin.total, this.pPot);
      this.plusTard(fin.abattage ? 1.3 : 0.7, () => {
        p.joueurs.forEach((j, i) => this.jetons.regler(`j${i}`, j.jetons, this.sieges[i].pJetons, fin.gains[i] ? 'pot' : undefined));
        this.jetons.regler('pot', 0, this.pPot);
      });
      p.joueurs.forEach((j, i) => { const s = this.sieges[i]; if (!i || j.couche) return; this.plusTard(fin.abattage ? 0.7 : 0.2, () => s.perso.jouer(fin.gains[i] ? 'gagner' : 'perdre')); });
      if (fin.abattage) {
        const fortes = new Set();
        for (const i of fin.pots[0].gagnants) for (const c of cinqMeilleures([...p.joueurs[i].cartes, ...p.tableau])) fortes.add(c);
        this.plusTard(0.6, () => {
          for (const c of [...this.tableau, ...this.sieges.flatMap((s) => (s.etat === 'visible' ? s.cartes : []))]) { c.cadre.visible = fortes.has(c.valeur); c.mFace.color.set(fortes.has(c.valeur) ? '#fff' : '#7d7d7d'); }
        });
      }
    }

    /* Personnages et étiquettes */
    this.actif = p.aJouer;
    this.sieges.forEach((s, i) => s.perso?.reflechir(i === p.aJouer));
    this.etiqueter(p, titre, fin);
  }

  etiqueter(p, titre, fin) {
    p.joueurs.forEach((j, i) => {
      const source = document.querySelector(i ? `#sieges .siege:nth-child(${i})` : '#moi');
      const parle = source?.querySelector('.parle');
      const mot = parle?.textContent ?? '';
      const d = i ? this.divs[i - 1] : this.divs.at(-1);
      d.className = `etiquette ${i ? '' : 'moi3d'} ${j.couche ? 'couche' : ''} ${p.aJouer === i ? 'actif' : ''}`;
      d.innerHTML = `<div class="plaque"><b>${i ? j.nom : 'Toi'}</b> <span>${j.jetons.toLocaleString('fr-FR')}</span></div>${mot ? `<div class="dit ${parle.classList.contains('mise') ? 'mise' : ''}">${mot}</div>` : ''}`;
    });
    const pot = this.divs.at(-2);
    pot.classList.toggle('titre3d', !!fin);
    pot.textContent = fin ? titre : `Pot : ${p.pot.toLocaleString('fr-FR')}`;
  }

  // Un joueur vient de parler : il fait le geste, les autres réagissent.
  action(i, type, montant, pot) {
    const s = this.sieges[i];
    s?.perso?.jouer(type);
    const grosse = (type === 'miser' || type === 'relancer') && montant > pot * 0.6 && montant > 60;
    this.sieges.forEach((x, k) => { if (x.perso && k !== i && grosse && x.etat !== 'couche') this.plusTard(0.25 + Math.random() * 0.3, () => x.perso.jouer('surpris')); });
    this.vedette = { i, t: this.temps + 1.4 };
  }

  changerLettres() { oublierFaces(); for (const c of [...this.tableau, ...this.sieges.flatMap((s) => s.cartes), ...(this.jeu?.cartes ?? [])]) { const v = c.valeur; c.valeur = undefined; c.montrer(v ?? null); } }

  /* ---------- Chaque image ---------- */

  tete(i) { return i ? this.sieges[i].perso.groupe.position.clone().setY(0.52) : this.camera.position.clone().add(V(0, -0.1, 0)); }

  image() {
    const maintenant = performance.now();
    const brut = (maintenant - this.horloge) / 1000;
    this.horloge = maintenant;
    if (!this.vue || !this.zone.offsetParent) return;
    const dt = Math.min(0.05, brut);
    this.temps += dt;
    // Trop lent : on baisse la finesse de l'image plutôt que la fluidité.
    if (brut < 0.5) this.lent = this.lent * 0.96 + brut * 0.04;
    if (this.lent > 0.03 && this.densite > 1 && this.temps > 4) { this.densite = Math.max(1, this.densite - 0.35); this.lent = 0.016; this.cadrer(); }
    const dus = this.agenda.filter((a) => a.t <= this.temps);
    if (dus.length) { this.agenda = this.agenda.filter((a) => a.t > this.temps); for (const a of dus) a.faire(); }

    this.jeu?.animer(dt);
    const vedette = this.vedette && this.vedette.t > this.temps ? this.vedette.i : this.actif;
    this.sieges.forEach((s, i) => {
      if (!s.perso) return;
      let point;
      if (this.actif === i && Math.sin(this.temps * 1.3 + i) > -0.2) point = s.pCartes;
      else if (vedette >= 0 && vedette !== i && Math.sin(this.temps * 0.8 + i * 2.1) > -0.65) point = this.tete(vedette);
      else point = V(0, 0, this.zTableau);
      s.perso.regard.copy(point).sub(s.perso.groupe.position).applyAxisAngle(V(0, 1, 0), -s.lacet);
      s.perso.animer(dt);
    });
    for (const c of this.tableau) c.animer(dt);
    for (const s of this.sieges) for (const c of s.cartes) c.animer(dt);
    this.jetons.animer(dt);
    if (this.butBouton && !this.jeu) this.bouton.position.lerp(this.butBouton, 1 - Math.exp(-6 * dt));

    const m = this.souris, k = calme.matches ? 0 : 1;
    m.cx += (m.x - m.cx) * 0.04; m.cy += (m.y - m.cy) * 0.04;
    this.camera.position.copy(this.vue.pos).add(V(m.cx * 0.16 * k, -m.cy * 0.07 * k, 0));
    this.camera.lookAt(this.vue.cible);
    this.rendu.render(this.scene, this.camera);
    if (this.jeu) this.jeu.placerEtiquettes(); else if (this.sieges.length) this.placerEtiquettes();
  }

  // Position à l'écran d'une étiquette accrochée au point v.
  lieu(d, v, centre) {
    const l = this.zone.clientWidth, h = this.zone.clientHeight;
    const q = v.project(this.camera), w = d.offsetWidth;
    const x = ((q.x + 1) / 2) * l - (centre ? w / 2 : 0);
    return { d, w, h: d.offsetHeight, x: Math.max(4, Math.min(l - w - 4, x)), y: ((1 - q.y) / 2) * h };
  }

  placerEtiquettes() {
    const lieu = (...a) => this.lieu(...a);
    const noms = this.sieges.slice(1).map((s, k) => {
      const e = lieu(this.divs[k], s.perso.groupe.position.clone().setY(s.nom === 'Inès' ? 0.9 : s.nom === 'Lucie' ? 0.76 : 0.71), true);
      e.y -= e.h;
      return e;
    });
    // Deux étiquettes se touchent : la plus haute monte.
    for (let k = 1; k < noms.length; k++) {
      const [a, b] = noms[k - 1].y < noms[k].y ? [noms[k - 1], noms[k]] : [noms[k], noms[k - 1]];
      if (a.x < b.x + b.w + 4 && b.x < a.x + a.w + 4 && a.y + a.h + 4 > b.y) a.y = b.y - a.h - 4;
    }
    const pot = lieu(this.divs.at(-2), this.pPot.clone().add(V(0, 0.02, this.forme.startsWith('large') ? -0.075 : -0.045)), true);
    pot.y -= pot.h;
    const moi = lieu(this.divs.at(-1), V(0.225, 0.03, this.b - 0.13), false);
    moi.y -= moi.h / 2;
    for (const e of [...noms, moi, pot]) e.d.style.transform = `translate(${e.x.toFixed(1)}px, ${e.y.toFixed(1)}px)`;
  }
}
