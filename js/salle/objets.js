import * as THREE from 'three';
import { couleur, rang } from '../cartes.js';
import { lettre } from '../cartes-dessin.js';

export const texture = (l, h, peindre, options = {}) => {
  const c = document.createElement('canvas');
  c.width = l; c.height = h;
  peindre(c.getContext('2d'), l, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  Object.assign(t, options);
  return t;
};

/* ---------- Cartes ---------- */

export const FORMAT = 1.4; // hauteur / largeur
const SIGNES = [
  'M50 5c7 14 42 35 42 58 0 12-9 19-19 19-8 0-14-3-18-9 1 9 5 16 12 22H33c7-6 11-13 12-22-4 6-10 9-18 9C17 82 8 75 8 63 8 40 43 19 50 5Z',
  'M50 92C22 66 6 49 6 30 6 16 16 7 28 7c10 0 18 6 22 15C54 13 62 7 72 7c12 0 22 9 22 23 0 19-16 36-44 62Z',
  'M50 4c9 17 21 32 36 46-15 14-27 29-36 46C41 79 29 64 14 50 29 36 41 21 50 4Z',
  'M50 5a21 21 0 0 1 17 33 21 21 0 1 1-12 34c1 10 5 17 12 23H33c7-6 11-13 12-23a21 21 0 1 1-12-34A21 21 0 0 1 50 5Z',
];
export function dessinerSigne(g, s, x, y, t) {
  g.save(); g.translate(x, y); g.scale(t / 100, t / 100); g.fill(new Path2D(SIGNES[s])); g.restore();
}

let faces = new Map();
export function oublierFaces() { for (const t of faces.values()) t.dispose(); faces = new Map(); }
export function face(c) {
  if (!faces.has(c)) {
    faces.set(c, texture(320, 448, (g, l, h) => {
      const s = couleur(c);
      g.fillStyle = '#fffefa'; g.fillRect(0, 0, l, h);
      g.fillStyle = s === 1 || s === 2 ? '#c1121f' : '#17211d';
      g.font = '700 178px Rockwell, "Rockwell Nova", "Roboto Slab", "Sitka Small", Georgia, serif';
      g.textBaseline = 'alphabetic';
      const t = lettre(rang(c));
      if (t.length > 1) { g.save(); g.scale(0.8, 1); g.fillText(t, 20, 160); g.restore(); } else g.fillText(t, 24, 160);
      dessinerSigne(g, s, 118, 238, 180);
    }));
  }
  return faces.get(c);
}
let dos;
export function textureDos() {
  return (dos ??= texture(320, 448, (g, l, h) => {
    g.fillStyle = '#fffefa'; g.fillRect(0, 0, l, h);
    g.fillStyle = '#a3262f'; g.beginPath(); g.roundRect(20, 20, l - 40, h - 40, 14); g.fill(); g.clip();
    g.strokeStyle = '#e9b9ae'; g.lineWidth = 3;
    for (let k = -h; k < l + h; k += 26) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + h, h); g.moveTo(k + h, 0); g.lineTo(k, h); g.stroke(); }
    g.fillStyle = '#a3262f'; g.beginPath(); g.arc(l / 2, h / 2, 62, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#e9b9ae'; dessinerSigne(g, 0, l / 2 - 36, h / 2 - 38, 72);
  }));
}

const rectangle = (l, h, r) => {
  const s = new THREE.Shape(), x = -l / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + l - r, y); s.quadraticCurveTo(x + l, y, x + l, y + r); s.lineTo(x + l, y + h - r); s.quadraticCurveTo(x + l, y + h, x + l - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
};
const gFace = new THREE.ShapeGeometry(rectangle(1, FORMAT, 0.09), 6);
{ const p = gFace.attributes.position, u = gFace.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) + 0.5, p.getY(i) / FORMAT + 0.5); }
const gTranche = new THREE.ExtrudeGeometry(rectangle(0.998, FORMAT - 0.002, 0.09), { depth: 0.012, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -0.006);
const gCadre = new THREE.ShapeGeometry(rectangle(1.1, FORMAT + 0.1, 0.13), 6);
const mTranche = new THREE.MeshStandardMaterial({ color: '#efece4', roughness: 0.7 });
const mCadre = new THREE.MeshBasicMaterial({ color: '#f4c430', toneMapped: false });

// Une carte d'une unité de large, face vers +z.
export class Carte extends THREE.Group {
  constructor() {
    super();
    this.mFace = new THREE.MeshStandardMaterial({ roughness: 0.5, map: textureDos() });
    const recto = new THREE.Mesh(gFace, this.mFace);
    recto.position.z = 0.0065;
    const verso = new THREE.Mesh(gFace, new THREE.MeshStandardMaterial({ roughness: 0.5, map: textureDos() }));
    verso.position.z = -0.0065; verso.rotation.y = Math.PI;
    const tranche = new THREE.Mesh(gTranche, mTranche);
    tranche.castShadow = true;
    recto.receiveShadow = verso.receiveShadow = true;
    this.cadre = new THREE.Mesh(gCadre, mCadre);
    this.cadre.position.z = -0.012; this.cadre.visible = false;
    this.add(recto, verso, tranche, this.cadre);
    this.valeur = undefined;
    this.anim = null;
    this.visible = false;
  }

  montrer(c) { if (c !== this.valeur) { this.valeur = c; this.mFace.map = c === null ? textureDos() : face(c); } }

  // Va vers une place, avec un petit arc.
  aller({ pos, rot, taille }, { delai = 0, duree = 0.42, arc = 0.12, fin } = {}) {
    const q = new THREE.Quaternion().setFromEuler(rot);
    this.but = { pos: pos.clone(), q, taille };
    this.anim = { p0: this.position.clone(), q0: this.quaternion.clone(), t0: this.scale.x, t: -delai, duree, arc, fin };
  }

  poser({ pos, rot, taille }) { this.position.copy(pos); this.quaternion.setFromEuler(rot); this.scale.setScalar(taille); this.anim = null; }

  animer(dt) {
    const a = this.anim;
    if (!a) return;
    a.t += dt;
    if (a.t < 0) return;
    const u = Math.min(1, a.t / a.duree), e = 1 - (1 - u) ** 3;
    this.position.lerpVectors(a.p0, this.but.pos, e);
    this.position.y += Math.sin(u * Math.PI) * a.arc;
    this.quaternion.slerpQuaternions(a.q0, this.but.q, e);
    this.scale.setScalar(a.t0 + (this.but.taille - a.t0) * e);
    if (u >= 1) { this.anim = null; a.fin?.(); }
  }
}

/* ---------- Jetons ---------- */

const VALEURS = [[500, '#1c1c20', '#f0e3b8'], [100, '#1f4f8f', '#f4f1e8'], [25, '#b3202c', '#f4f1e8'], [5, '#ece7d8', '#2f6d55'], [1, '#d8952b', '#fff5dc']];
export const RAYON = 0.033, HAUT = 0.0088, CAPACITE = 130;

export class Jetons extends THREE.Group {
  constructor() {
    super();
    const g = new THREE.CylinderGeometry(RAYON, RAYON, HAUT, 40, 1);
    this.lots = VALEURS.map(([v, fond, tache]) => {
      const flanc = texture(512, 32, (c) => { c.fillStyle = fond; c.fillRect(0, 0, 512, 32); c.fillStyle = tache; for (let k = 0; k < 8; k++) c.fillRect(k * 64, 0, 26, 32); });
      const dessus = texture(256, 256, (c) => {
        c.fillStyle = fond; c.fillRect(0, 0, 256, 256);
        c.fillStyle = tache; for (let k = 0; k < 8; k++) { c.beginPath(); c.moveTo(128, 128); c.arc(128, 128, 130, k * Math.PI / 4, k * Math.PI / 4 + 0.32); c.fill(); }
        c.fillStyle = fond; c.beginPath(); c.arc(128, 128, 92, 0, 7); c.fill();
        c.strokeStyle = tache; c.lineWidth = 5; c.beginPath(); c.arc(128, 128, 80, 0, 7); c.stroke();
        c.fillStyle = tache; c.font = `700 ${v > 99 ? 72 : 92}px Rockwell, Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(v, 128, 136);
      });
      const mat = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.42 });
      const m = new THREE.InstancedMesh(g, [mat(flanc), mat(dessus), mat(dessus)], CAPACITE);
      m.castShadow = m.receiveShadow = true;
      m.count = 0;
      m.frustumCulled = false;
      this.add(m);
      return m;
    });
    this.piles = new Map();
    this.sale = true;
  }

  pile(cle) { if (!this.piles.has(cle)) this.piles.set(cle, []); return this.piles.get(cle); }

  // Met `montant` sur la pile `cle`, à l'endroit `place` ; les jetons manquants viennent de la pile `source`.
  regler(cle, montant, place, source, delai = 0) {
    const liste = this.pile(cle);
    const voulu = [];
    let reste = montant;
    VALEURS.forEach(([v], k) => { let n = Math.floor(reste / v); reste -= n * v; n = Math.min(n, 16); while (n-- > 0) voulu.push(k); });
    const garde = [], reserve = source ? this.pile(source) : [];
    const colonnes = [];
    for (const k of voulu) {
      let i = liste.findIndex((x) => x.k === k), j;
      if (i >= 0) [j] = liste.splice(i, 1);
      else if ((i = reserve.findIndex((x) => x.k === k)) >= 0) { [j] = reserve.splice(i, 1); }
      else j = { k, pos: (source && this.places?.get(source) ? this.places.get(source) : place).clone(), yaw: Math.random() * 6 };
      let c = colonnes.at(-1);
      if (!c || c.k !== k || c.n >= 8) colonnes.push((c = { k, n: 0 }));
      j.col = colonnes.length - 1; j.rang = c.n++;
      garde.push(j);
    }
    const nc = colonnes.length;
    garde.forEach((j, ordre) => {
      // Colonnes en quinconce, serrées comme sur une vraie table.
      const rangee = Math.floor(j.col / 3), dans = Math.min(3, nc - rangee * 3);
      const x = ((j.col % 3) - (dans - 1) / 2) * RAYON * 2.12, z = (rangee - (Math.ceil(nc / 3) - 1) / 2) * RAYON * 1.95;
      const but = place.clone().add(new THREE.Vector3(x + Math.sin(j.yaw * 9) * 0.0012, HAUT * (j.rang + 0.5), z + Math.cos(j.yaw * 7) * 0.0012));
      if (!j.but || j.but.distanceToSquared(but) > 1e-7) { j.de = j.pos.clone(); j.but = but; j.t = -delai - (j.de.distanceTo(but) > 0.09 ? ordre * 0.018 : 0); }
    });
    this.piles.set(cle, garde);
    (this.places ??= new Map()).set(cle, place.clone());
    this.sale = true;
  }

  vider() { this.piles.clear(); this.sale = true; }

  animer(dt) {
    let bouge = false;
    for (const l of this.piles.values()) for (const j of l) if (j.but && j.t < 1e8) {
      bouge = true;
      j.t += dt;
      const d = j.de.distanceTo(j.but), u = Math.max(0, Math.min(1, j.t / (0.24 + d * 0.32))), e = 1 - (1 - u) ** 3;
      j.pos.lerpVectors(j.de, j.but, e);
      if (d > 0.09) j.pos.y += Math.sin(u * Math.PI) * (0.03 + d * 0.09);
      if (u >= 1) { j.pos.copy(j.but); j.t = 1e9; }
    }
    if (!bouge && !this.sale) return;
    this.sale = false;
    const n = this.lots.map(() => 0), m = new THREE.Matrix4(), q = new THREE.Quaternion(), y = new THREE.Vector3(0, 1, 0), un = new THREE.Vector3(1, 1, 1);
    for (const l of this.piles.values()) for (const j of l) if (n[j.k] < CAPACITE) this.lots[j.k].setMatrixAt(n[j.k]++, m.compose(j.pos, q.setFromAxisAngle(y, j.yaw), un));
    this.lots.forEach((o, k) => { o.count = n[k]; o.instanceMatrix.needsUpdate = true; });
  }
}
