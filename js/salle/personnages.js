import * as THREE from 'three';
import { boudin, boule, couper, creuser, fondre, oeuf, pave, sculpter } from './sculpture.js';

/* ---------- Tête ---------- */

// Repère de la tête : origine au centre du crâne, +z vers l'avant, +y vers le haut, en mètres.
function peau({ machoire = 1, joues = 1, nez = 1, menton = 1 }) {
  return (x0, y, z) => {
    const x = Math.abs(x0);
    let d = oeuf(x, y, z, 0, 0.022, -0.006, 0.086, 0.1, 0.098);
    d = fondre(d, oeuf(x, y, z, 0, -0.052, 0.018, 0.064 * machoire, 0.064, 0.07), 0.06);
    d = fondre(d, boule(x, y, z, 0.04, -0.024, 0.056, 0.031 * joues), 0.045);
    d = fondre(d, boule(x, y, z, 0, -0.1, 0.052, 0.021 * menton), 0.04);
    d = fondre(d, boudin(x, y, z, 0, 0.038, 0.088, 0.04, 0.04, 0.076, 0.008), 0.03);
    d = creuser(d, boule(x, y, z, 0.034, 0.011, 0.104, 0.019), 0.022);
    d = fondre(d, boudin(x, y, z, 0, 0.022, 0.09, 0, -0.018, 0.106 + 0.008 * nez, 0.0075, 0.0125 * nez), 0.014);
    d = fondre(d, boule(x, y, z, 0.0115 * nez, -0.021, 0.099, 0.008 * nez), 0.01);
    let oreille = oeuf(x, y, z, 0.09, 0.002, -0.008, 0.011, 0.029, 0.019);
    oreille = creuser(oreille, oeuf(x, y, z, 0.1, 0.005, -0.004, 0.008, 0.017, 0.01), 0.006);
    d = fondre(d, oreille, 0.01);
    return fondre(d, boudin(x, y, z, 0, -0.07, -0.02, 0, -0.21, -0.03, 0.044, 0.052), 0.035);
  };
}

const visage = (x, y, z, h = 0) => oeuf(x, y, z, 0, -0.03 + h, 0.115, 0.07, 0.085, 0.07);

const COIFFURES = {
  carre(x0, y, z) {
    const x = Math.abs(x0);
    let d = oeuf(x, y, z, 0, 0.034, -0.016, 0.1, 0.104, 0.108);
    d = fondre(d, boudin(x, y, z, 0.08, 0.02, -0.02, 0.083, -0.09, 0.012, 0.03, 0.026), 0.04);
    d = fondre(d, boudin(x, y, z, 0.03, 0, -0.08, 0.04, -0.085, -0.055, 0.045, 0.036), 0.05);
    d = creuser(d, visage(x, y, z, 0), 0.012);
    // Frange, découpée droite au-dessus des sourcils.
    const frange = couper(oeuf(x, y, z, 0, 0.036, -0.002, 0.092, 0.1, 0.106), couper(0.052 - y, 0.02 - z));
    return fondre(d, frange, 0.012) + 0.0012 * Math.sin(x * 420 + y * 30);
  },
  gomine(x0, y, z) {
    const x = Math.abs(x0);
    let d = oeuf(x, y, z, 0, 0.046, -0.022, 0.091, 0.092, 0.1);
    d = fondre(d, boudin(x0, y, z, -0.04, 0.115, 0.03, 0.05, 0.118, 0.024, 0.024, 0.02), 0.04);
    const limite = 0.062 - 0.42 * Math.max(0, 0.07 - z) + (z < -0.01 ? 0.02 : 0);
    d += 0.0024 * Math.sin((x0 + 0.02 * z) * 230) * Math.min(1, Math.max(0, (y - limite - 0.012) * 22));
    return couper(d, (limite - y) * 0.8);
  },
  boucles: (() => {
    const b = [];
    for (let k = 0; k < 74; k++) {
      const t = 1 - (k + 0.5) / 74 * 1.62, a = k * 2.39996;
      const r = Math.sqrt(Math.max(0, 1 - t * t));
      const p = [Math.cos(a) * r * 0.108, 0.024 + t * 0.112, -0.02 + Math.sin(a) * r * 0.108, 0.026 + 0.009 * Math.abs(Math.sin(k * 7.3))];
      if (visage(p[0], p[1], p[2], 0.004) > 0.012) b.push(p);
    }
    return (x, y, z) => {
      let d = oeuf(x, y, z, 0, 0.03, -0.022, 0.1, 0.108, 0.104);
      for (const [a, c, e, r] of b) d = fondre(d, boule(x, y, z, a, c, e, r), 0.012);
      return creuser(d, visage(x, y, z, 0.004), 0.012);
    };
  })(),
  queue(x0, y, z) {
    const x = Math.abs(x0);
    let d = oeuf(x, y, z, 0, 0.033, -0.014, 0.092, 0.1, 0.103);
    // Raie sur le côté, mèches ramenées en arrière ; le bord sur le front reste net.
    const raie = x0 + 0.03;
    d += 0.0016 * Math.sin(Math.atan2(raie, y + 0.06) * 30 + z * 24) + 0.003 * Math.exp(-raie * raie * 9000) * (y > 0.08 ? 1 : 0);
    d = couper(d, (0.074 - 0.62 * Math.max(0, 0.078 - z) - 5 * raie * raie - y) * 0.75);
    d = fondre(d, boule(x0, y, z, 0.01, -0.012, -0.118, 0.03), 0.02);
    d = fondre(d, boudin(x0, y, z, 0.02, -0.03, -0.12, 0.085, -0.09, -0.075, 0.03, 0.032), 0.02);
    d = fondre(d, boudin(x0, y, z, 0.085, -0.09, -0.075, 0.103, -0.15, 0.012, 0.032, 0.027), 0.02);
    return fondre(d, boudin(x0, y, z, 0.103, -0.15, 0.012, 0.094, -0.235, 0.05, 0.027, 0.008), 0.02) + 0.0014 * Math.sin(x0 * 330 + z * 260 + y * 60) * (y < -0.02 ? 1 : 0);
  },
  couronne(x0, y, z, skin) {
    const x = Math.abs(x0);
    const d = skin(x0, y, z) - 0.011 - 0.002 * Math.sin(y * 300 + z * 120);
    return couper(couper(d, y - 0.045 - 0.12 * Math.max(0, -z - 0.02)), couper(-0.06 - y, couper(z - 0.012, 0.05 - Math.hypot(x, z * 0.8))));
  },
  chignon(x0, y, z) {
    const x = Math.abs(x0);
    let d = oeuf(x, y, z, 0, 0.034, -0.014, 0.092, 0.099, 0.103);
    d = couper(d, (0.066 - 0.75 * Math.max(0, 0.075 - z) - y) * 0.8);
    d = fondre(d, boudin(x, y, z, 0, 0.1, -0.04, 0, 0.14, -0.055, 0.03, 0.03), 0.02);
    const tours = boule(x0, y, z, 0, 0.168, -0.062, 0.05) + 0.004 * Math.sin(Math.atan2(z + 0.062, x0) * 9 + y * 130);
    return fondre(d, tours, 0.012) + 0.0016 * Math.sin(Math.atan2(x0, z + 0.03) * 34);
  },
};

function barbe(skin) {
  return (x0, y, z) => {
    const x = Math.abs(x0);
    const d = skin(x0, y, z) - 0.0045 + 0.0008 * Math.sin(x0 * 700) * Math.sin(y * 650);
    const haut = y - (-0.036 + 1.1 * Math.max(0, x - 0.03));
    let b = couper(d, couper(haut, couper(-0.128 - y, 0.012 - z)));
    b = creuser(b, oeuf(x, y, z, 0, -0.054, 0.1, 0.03, 0.0095, 0.05), 0.004);
    return b;
  };
}
const moustache = (x0, y, z) => {
  const x = Math.abs(x0);
  const d = fondre(boudin(x, y, z, 0.004, -0.036, 0.104, 0.034, -0.046, 0.092, 0.0115, 0.009), boudin(x, y, z, 0.034, -0.046, 0.092, 0.052, -0.036, 0.075, 0.008, 0.003), 0.01);
  return d + 0.001 * Math.sin(x0 * 900);
};

/* ---------- Corps ---------- */

// Repère du corps : origine sur l'assise, +z vers la table.
function tronc({ large = 1, ventre = 0 }) {
  return (x0, y, z) => {
    const x = Math.abs(x0);
    let d = pave(x, y, z, 0, 0.28, 0, 0.145 * large, 0.27, 0.092, 0.085);
    d = fondre(d, boudin(x, y, z, 0, 0.535, -0.012, 0.15 * large, 0.525, -0.012, 0.062, 0.058), 0.09);
    d = fondre(d, boudin(x, y, z, 0, 0.61, -0.022, 0.1 * large, 0.56, -0.015, 0.05, 0.04), 0.06);
    if (ventre) d = fondre(d, oeuf(x, y, z, 0, 0.2, 0.06, 0.15 * large, 0.17, 0.09 + ventre), 0.09);
    return d;
  };
}
// Ouverture en V devant, de la hauteur `bas` jusqu'au col.
const enV = (x, y, z, bas, pente, bord = 0) => couper(Math.abs(x) - bord - (y - bas) * pente, couper(bas - y, -z));

function main(cote, ferme) {
  return (x1, y, z) => {
    const x = x1 * cote;
    let d = pave(x, y, z, 0, 0, 0.042, 0.036, 0.0125, 0.04, 0.012);
    d = fondre(d, boudin(x, y, z, 0, 0, -0.02, 0, 0, 0.02, 0.024, 0.024), 0.02);
    for (let k = 0; k < 4; k++) {
      const a = -0.027 + k * 0.018;
      const l = [0.036, 0.043, 0.041, 0.031][k];
      if (ferme) {
        d = fondre(d, boudin(x, y, z, a, 0.002, 0.078, a, -0.02, 0.092, 0.0105, 0.01), 0.007);
        d = fondre(d, boudin(x, y, z, a, -0.02, 0.092, a, -0.03, 0.062, 0.01, 0.009), 0.005);
      } else {
        const e = a * 1.25;
        d = fondre(d, boudin(x, y, z, a, 0.002, 0.078, e, 0.006, 0.078 + l * 0.6, 0.0098, 0.009), 0.008);
        d = fondre(d, boudin(x, y, z, e, 0.006, 0.078 + l * 0.6, e * 1.06, -0.006, 0.078 + l * 1.45, 0.009, 0.0074), 0.004);
      }
    }
    const pouce = ferme ? boudin(x, y, z, -0.034, -0.006, 0.03, -0.012, -0.03, 0.078, 0.0125, 0.01) : boudin(x, y, z, -0.034, -0.002, 0.024, -0.064, -0.004, 0.068, 0.0125, 0.009);
    return fondre(d, pouce, 0.014);
  };
}

/* ---------- Les cinq joueurs ---------- */

const GENS = {
  Nadia: {
    peau: '#e3b08f', levres: '#a8484a', iris: '#4d3524', cheveux: '#2b1b14', coiffure: 'carre', sourcils: [0.0034, 0.004],
    forme: { machoire: 0.93, joues: 0.96, nez: 0.9 }, corps: { large: 0.92 }, haut: '#24395c', manches: '#24395c', cils: 1.5, lunettes: true,
    tenue: 'colroule', penche: 0.02, repos: [[0.12, 0.44], [-0.1, 0.43]],
  },
  Marco: {
    peau: '#d29a70', levres: '#a3644f', iris: '#3a2a1c', cheveux: '#17110e', coiffure: 'gomine', sourcils: [0.006, -0.002], barbe: '#1f1713',
    forme: { machoire: 1.12, joues: 0.95, nez: 1.15, menton: 1.2 }, corps: { large: 1.1 }, haut: '#7c1f2b', manches: '#7c1f2b', retrousse: true, cils: 0.8,
    tenue: 'chemise', penche: 0.12, repos: [[0.2, 0.4], [-0.2, 0.4]],
  },
  Lucie: {
    peau: '#f0c3a6', levres: '#c25b55', iris: '#3f7a52', cheveux: '#a4421a', coiffure: 'boucles', sourcils: [0.0036, 0.009],
    forme: { machoire: 0.96, joues: 1.1, nez: 0.86 }, corps: { large: 0.9 }, haut: '#f1ece2', manches: '#c98d1e', veste: '#c98d1e', cils: 1.4,
    tenue: 'gilet', penche: 0.08, repos: [[0.09, 0.4], [-0.09, 0.4]],
  },
  Bernard: {
    peau: '#e5ab8d', levres: '#b06a58', iris: '#4b6f8f', cheveux: '#c9c5bd', coiffure: 'couronne', sourcils: [0.0062, 0.002], moustache: '#c9c5bd',
    forme: { machoire: 1.16, joues: 1.15, nez: 1.25 }, corps: { large: 1.14, ventre: 0.05 }, haut: '#eef0ee', manches: '#eef0ee', veste: '#23402f', cils: 0.7,
    tenue: 'costume', penche: 0.0, repos: [[0.17, 0.42], [-0.17, 0.42]],
  },
  Inès: {
    peau: '#7b4a30', levres: '#7a332f', iris: '#2a1a12', cheveux: '#120d0c', coiffure: 'chignon', sourcils: [0.004, 0.005],
    forme: { machoire: 0.98, joues: 1.06, nez: 1.05 }, corps: { large: 0.95 }, haut: '#d6543a', manches: '#d6543a', cils: 1.5, creoles: true,
    tenue: 'sweat', penche: 0.06, repos: [[0.15, 0.36], [-0.05, 0.42]],
  },
  Camille: {
    peau: '#e9bb9c', levres: '#b23a45', iris: '#5a4a2e', cheveux: '#3a2015', coiffure: 'queue', sourcils: [0.0036, 0.006],
    forme: { machoire: 0.92, joues: 1.02, nez: 0.88 }, corps: { large: 0.93 }, haut: '#f4f3ee', manches: '#f4f3ee', veste: '#1b1b22', noeud: '#b4862f', cils: 1.6,
    tenue: 'costume', badge: true, penche: 0.03, repos: [[0.13, 0.36], [-0.13, 0.36]],
  },
};
export const connus = Object.keys(GENS);

const cacheMains = {};
function geometrieMain(cote, ferme) {
  const cle = `${cote}${ferme}`;
  return (cacheMains[cle] ??= sculpter(main(cote, ferme), [-0.085, -0.055, -0.055], [0.085, 0.035, 0.16], 0.0042));
}

function textureOeil(iris) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#f6f3ee'; g.fillRect(0, 0, 512, 256);
  const cx = 128, cy = 128;
  g.fillStyle = '#1b1411'; g.beginPath(); g.arc(cx, cy, 45, 0, 7); g.fill();
  const d = g.createRadialGradient(cx, cy, 8, cx, cy, 42);
  d.addColorStop(0, iris); d.addColorStop(0.65, iris); d.addColorStop(1, '#1b1411');
  g.fillStyle = d; g.beginPath(); g.arc(cx, cy, 42, 0, 7); g.fill();
  g.fillStyle = '#0a0706'; g.beginPath(); g.arc(cx, cy, 19, 0, 7); g.fill();
  g.fillStyle = '#ffffffee'; g.beginPath(); g.arc(cx - 15, cy - 16, 7, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lisser = (t) => t * t * (3 - 2 * t);
const vers = (a, b, vitesse, dt) => a + (b - a) * (1 - Math.exp(-vitesse * dt));

const BRAS = 0.285, AVANT = 0.265;

export class Personnage {
  constructor(nom, graine = 1) {
    const p = (this.def = GENS[nom]);
    this.nom = nom;
    this.groupe = new THREE.Group();
    this.phase = graine * 1.7;
    const tissu = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.86, sheen: 0.6, sheenRoughness: 0.6, sheenColor: new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.35) });
    const mPeau = new THREE.MeshPhysicalMaterial({ color: p.peau, roughness: 0.56, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ff8f70') });
    const mCheveux = new THREE.MeshStandardMaterial({ color: p.cheveux, roughness: 0.52 });
    const mHaut = tissu(p.haut), mManche = tissu(p.manches), mVeste = p.veste && tissu(p.veste);
    const metal = new THREE.MeshStandardMaterial({ color: '#d8a93a', metalness: 1, roughness: 0.28 });
    const noir = new THREE.MeshStandardMaterial({ color: '#15110f', roughness: 0.4 });
    const pose = (g, m, parent) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };

    /* Buste */
    this.buste = new THREE.Group();
    this.groupe.add(this.buste);
    const t = tronc(p.corps);
    const boite = [[-0.27, 0.02, -0.17], [0.27, 0.72, 0.24]];
    const L = p.corps.large ?? 1;
    const poitrine = (x, y, z) => fondre(t(x, y, z) + 0.008, boudin(x, y, z, 0, 0.58, -0.022, 0, 0.72, -0.012, 0.055, 0.052), 0.05);
    if (p.tenue === 'colroule') {
      pose(sculpter((x, y, z) => fondre(t(x, y, z), boudin(x, y, z, 0, 0.6, -0.02, 0, 0.685, -0.01, 0.06, 0.058), 0.03) + 0.0008 * Math.sin(Math.atan2(x, z) * 60) * (y > 0.63 ? 1 : 0), ...boite, 0.0115), mHaut, this.buste);
    } else if (p.tenue === 'chemise') {
      pose(sculpter(poitrine, ...boite, 0.0115), mPeau, this.buste);
      pose(sculpter((x, y, z) => couper(creuser(t(x, y, z) - 0.004, enV(x, y, z, 0.4, 0.3, 0.004), 0.006), y - 0.645), ...boite, 0.0095), mHaut, this.buste);
      this.col(mHaut, 0.042, 0.3, L);
      const chaine = pose(new THREE.TorusGeometry(0.078, 0.0028, 8, 60), metal, this.buste);
      chaine.position.set(0, 0.575, 0.024); chaine.rotation.x = Math.PI / 2 + 0.62; chaine.scale.set(1, 1.18, 1);
    } else if (p.tenue === 'gilet') {
      pose(sculpter((x, y, z) => couper(creuser(poitrine(x, y, z), couper(0.61 - y, -1), 0.004), -1), ...boite, 0.0115), mPeau, this.buste);
      pose(sculpter((x, y, z) => couper(t(x, y, z), couper(y - 0.62, 0.075 - Math.hypot(x, (y - 0.665) * 0.9, z - 0.03))), ...boite, 0.0105), mHaut, this.buste);
      pose(sculpter((x, y, z) => couper(creuser(t(x, y, z) - 0.014, enV(x, y, z, 0.02, 0.1, 0.03), 0.008), couper(y - 0.64, 0.07 - Math.hypot(x, y - 0.665, z))), ...boite, 0.0095), mVeste, this.buste);
    } else if (p.tenue === 'costume') {
      pose(sculpter((x, y, z) => fondre(t(x, y, z), boudin(x, y, z, 0, 0.6, -0.02, 0, 0.665, -0.012, 0.062, 0.06), 0.03), ...boite, 0.0115), mHaut, this.buste);
      pose(sculpter((x, y, z) => couper(creuser(t(x, y, z) - 0.011, enV(x, y, z, 0.31, 0.32, 0), 0.006), couper(Math.abs(x) - 0.128 * L - 0.12 * Math.max(0, 0.4 - y), y - 0.61)), ...boite, 0.0095), mVeste, this.buste);
      this.col(mHaut, 0.03, 0.16, L);
      const noeud = tissu(p.noeud ?? '#8d1f2b');
      for (const s of [-1, 1]) {
        const aile = pose(sculpter((x, y, z) => boudin(x, y, z, 0, 0, 0, 0.045, 0, 0, 0.007, 0.0205), [-0.02, -0.03, -0.03], [0.075, 0.03, 0.03], 0.005), noeud, this.buste);
        aile.position.set(0, 0.606, 0.082); aile.scale.set(s * 1.15, 1.15, 0.6);
        if (s < 0) aile.material = Object.assign(noeud.clone(), { side: THREE.BackSide });
      }
      pose(new THREE.SphereGeometry(0.0115, 16, 12), noeud, this.buste).position.set(0, 0.606, 0.088);
      for (let k = 0; k < 3; k++) pose(new THREE.SphereGeometry(0.006, 12, 8), metal, this.buste).position.set(0, 0.29 - k * 0.055, (p.corps.ventre ? 0.147 : 0.108) + (p.corps.ventre ? 0.012 : 0.001) * k);
      if (p.badge) { const b = pose(pastille(), metal, this.buste); b.position.set(0.085, 0.435, 0.104); b.rotation.set(-0.12, 0.2, 0); }
    } else {
      pose(sculpter((x, y, z) => {
        const capuche = boudin(Math.abs(x), y, z, 0, 0.615, -0.085, 0.085, 0.625, -0.02, 0.036, 0.026);
        return fondre(fondre(t(x, y, z) - 0.006, capuche, 0.03), boudin(Math.abs(x), y, z, 0.085, 0.625, -0.02, 0.03, 0.57, 0.075, 0.024, 0.016), 0.02);
      }, ...boite, 0.0105), mHaut, this.buste);
      for (const s of [-1, 1]) {
        const c = new THREE.CatmullRomCurve3([V(s * 0.03, 0.565, 0.092), V(s * 0.034, 0.52, 0.108), V(s * 0.03, 0.45, 0.108 + s * 0.002)]);
        pose(new THREE.TubeGeometry(c, 12, 0.0034, 6), new THREE.MeshStandardMaterial({ color: '#f3efe6', roughness: 0.8 }), this.buste);
      }
    }

    /* Tête */
    this.cou = new THREE.Group();
    this.cou.position.set(0, 0.63, -0.012);
    this.buste.add(this.cou);
    this.tete = new THREE.Group();
    this.tete.position.set(0, 0.165, 0.018);
    this.tete.scale.setScalar(1.17);
    this.cou.add(this.tete);
    const f = peau(p.forme);
    pose(sculpter(f, [-0.115, -0.2, -0.125], [0.115, 0.135, 0.14], 0.0048), mPeau, this.tete);
    pose(sculpter((x, y, z) => COIFFURES[p.coiffure](x, y, z, f), [-0.165, p.coiffure === 'queue' ? -0.26 : -0.15, -0.17], [0.165, 0.235, 0.14], 0.0056), mCheveux, this.tete);
    if (p.barbe) pose(sculpter(barbe(f), [-0.11, -0.14, -0.02], [0.11, 0.03, 0.13], 0.004), new THREE.MeshStandardMaterial({ color: p.barbe, roughness: 0.9 }), this.tete);
    if (p.moustache) pose(sculpter(moustache, [-0.07, -0.065, 0.05], [0.07, -0.015, 0.13], 0.003), new THREE.MeshStandardMaterial({ color: p.moustache, roughness: 0.8 }), this.tete);
    // Point du visage à la verticale de (x, y), pour poser la bouche et les sourcils à fleur de peau.
    this.surface = (x, y) => { let z = 0.16; for (let k = 0; k < 40; k++) { const d = f(x, y, z); if (d < 0.0004) break; z -= d * 0.8; } return z; };

    const oeil = new THREE.MeshPhysicalMaterial({ map: textureOeil(p.iris), roughness: 0.16, clearcoat: 0.6 });
    const mPaupiere = mPeau.clone();
    mPaupiere.color.multiplyScalar(0.86);
    mPaupiere.side = THREE.DoubleSide;
    this.yeux = []; this.paupieres = []; this.sourcils = [];
    for (const s of [-1, 1]) {
      const o = pose(new THREE.SphereGeometry(0.0205, 32, 24), oeil, this.tete);
      o.castShadow = false;
      o.position.set(s * 0.034, 0.011, 0.0745);
      this.yeux.push(o);
      const haut = new THREE.Group();
      haut.position.copy(o.position);
      const calotte = pose(new THREE.SphereGeometry(0.0218, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), mPaupiere, haut);
      calotte.castShadow = false;
      const cil = pose(new THREE.TorusGeometry(0.0219, 0.00095 * p.cils, 6, 24, Math.PI * 0.86), noir, haut);
      cil.rotation.set(Math.PI / 2, 0, Math.PI * 0.07);
      this.tete.add(haut);
      const bas = pose(new THREE.SphereGeometry(0.0215, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mPaupiere, this.tete);
      bas.castShadow = false;
      bas.position.copy(o.position); bas.rotation.x = 0.5;
      this.paupieres.push(haut);
      const [ep, courbe] = p.sourcils;
      const pts = [0.014, 0.027, 0.041, 0.053].map((x, k) => { const y = 0.0415 + [0, courbe * 0.8, courbe, -0.004][k]; return V(s * x, y, this.surface(x, y) + 0.0015); });
      const sourcil = new THREE.Group();
      const milieu = pts[1].clone().lerp(pts[2], 0.5);
      pts.forEach((q) => q.sub(milieu));
      const m = pose(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, ep, 8), p.coiffure === 'couronne' ? mCheveux : new THREE.MeshStandardMaterial({ color: p.cheveux, roughness: 0.9 }), sourcil);
      m.scale.z = 0.6; m.castShadow = false;
      sourcil.position.copy(milieu);
      sourcil.userData = { y: milieu.y, s };
      this.tete.add(sourcil);
      this.sourcils.push(sourcil);
    }
    this.mLevres = new THREE.MeshPhysicalMaterial({ color: p.levres, roughness: 0.45 });
    this.bouche = pose(new THREE.BufferGeometry(), this.mLevres, this.tete);
    this.bouche.castShadow = false;
    this.dents = pose(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: '#f7f2ea', roughness: 0.35, side: THREE.DoubleSide }), this.tete);
    this.dents.castShadow = false;
    this.humeur = { sourire: 0.15, ouvert: 0, colere: 0, surprise: 0 };
    this.cible = { ...this.humeur };
    this.base = { ...this.humeur, colere: nom === 'Marco' ? 0.25 : 0, sourire: { Nadia: 0.2, Marco: 0.4, Lucie: 0.75, Bernard: 0.45, Inès: 0.55, Camille: 0.6 }[nom] };
    this.dessinerBouche();

    if (p.lunettes) {
      const monture = new THREE.MeshStandardMaterial({ color: '#7a1f24', roughness: 0.3 });
      for (const s of [-1, 1]) {
        const v = pose(new THREE.TorusGeometry(0.0265, 0.0024, 10, 40), monture, this.tete);
        v.position.set(s * 0.0345, 0.008, 0.103); v.rotation.y = s * 0.16; v.scale.y = 0.9;
        const b = pose(new THREE.CylinderGeometry(0.0019, 0.0019, 0.1, 6), monture, this.tete);
        b.position.set(s * 0.077, 0.013, 0.05); b.rotation.set(Math.PI / 2, 0, s * -0.3);
      }
      const pont = pose(new THREE.TorusGeometry(0.0095, 0.002, 8, 16, Math.PI), monture, this.tete);
      pont.position.set(0, 0.008, 0.109);
    }
    if (p.creoles) for (const s of [-1, 1]) {
      const c = pose(new THREE.TorusGeometry(0.021, 0.0022, 8, 36), metal, this.tete);
      c.position.set(s * 0.094, -0.05, -0.004); c.rotation.y = Math.PI / 2 + s * 0.3;
    }

    /* Bras */
    this.bras = [-1, 1].map((s) => {
      const haut = pose(new THREE.CapsuleGeometry(0.047 * (L * 0.4 + 0.6), BRAS, 8, 20), mManche, this.groupe);
      const avant = pose(new THREE.CapsuleGeometry(1, 1, 1, 1), p.retrousse ? mPeau : mManche, this.groupe);
      avant.geometry = cone(p.retrousse ? 0.037 : 0.042, p.retrousse ? 0.026 : 0.033, AVANT);
      const poignet = pose(new THREE.TorusGeometry(p.retrousse ? 0.041 : 0.031, p.retrousse ? 0.009 : 0.0065, 10, 28), mManche, this.groupe);
      const paume = pose(geometrieMain(s, false), mPeau, this.groupe);
      const repos = V(p.repos[s < 0 ? 1 : 0][0], 0.312, p.repos[s < 0 ? 1 : 0][1]);
      repos.x = Math.abs(repos.x) * s;
      return {
        s, haut, avant, poignet, paume, repos, epaule: V(s * 0.172 * L, 0.528, -0.012),
        pos: repos.clone(), but: repos.clone(), rot: new THREE.Euler(0.05, -s * 0.45, 0), butRot: new THREE.Euler(0.05, -s * 0.45, 0), ferme: false, file: [],
      };
    });

    this.regard = V(0, 0.3, 1.2);
    this.regardLisse = this.regard.clone();
    this.clin = 1 + Math.random() * 3;
    this.penche = p.penche; this.pencheBut = p.penche; this.roulis = 0; this.roulisBut = 0;
    this.manie = 4 + Math.random() * 6;
    this.t = 0;
    this.hochement = 0; this.negation = 0;
  }

  col(matiere, hauteur, ecart, L) {
    for (const s of [-1, 1]) {
      const g = sculpter((x, y, z) => pave(x, y, z, 0, 0, 0, 0.036, hauteur, 0.0035, 0.0034) , [-0.045, -hauteur - 0.01, -0.01], [0.045, hauteur + 0.01, 0.01], 0.0035);
      const o = new THREE.Mesh(g, matiere);
      o.position.set(s * (0.04 + ecart * 0.05) * L, 0.617, 0.052 - ecart * 0.02);
      o.rotation.set(-0.5, s * 0.55, s * (0.62 - ecart * 0.4));
      o.castShadow = o.receiveShadow = true;
      this.buste.add(o);
    }
    const tour = new THREE.Mesh(new THREE.TorusGeometry(0.063, 0.0125, 10, 36, Math.PI * 1.35), matiere);
    tour.position.set(0, 0.64, -0.018); tour.rotation.set(Math.PI / 2 - 0.12, 0, -Math.PI * 0.175 + Math.PI); tour.scale.z = 1.9;
    tour.rotation.z = Math.PI * 0.825;
    tour.castShadow = tour.receiveShadow = true;
    this.buste.add(tour);
  }

  dessinerBouche() {
    const { sourire, ouvert } = this.humeur;
    const large = 0.0265 + 0.009 * Math.max(0, sourire);
    const y0 = -0.056;
    const n = 14, haut = [], bas = [];
    for (let k = 0; k <= n; k++) {
      const u = (k / n) * 2 - 1, x = u * large;
      const coin = y0 + sourire * 0.0155 * u * u - 0.001;
      const e = ouvert * 0.013 * (1 - u * u);
      haut.push(V(x, coin + e * 0.35 + 0.0012 * (1 - Math.abs(u * 2 - Math.sign(u))) , 0));
      bas.push(V(x, coin - e - 0.0008, 0));
    }
    for (const l of [haut, bas]) for (const q of l) q.z = this.surface(Math.abs(q.x), q.y) + 0.0006;
    const tubes = [[haut, 0.0026], [bas, 0.0033]].map(([l, r]) => {
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l), 26, r, 8);
      const a = g.attributes.position, c = new THREE.CatmullRomCurve3(l);
      // Les lèvres s'affinent vers les coins.
      for (let i = 0; i <= 26; i++) { const m = c.getPointAt(i / 26), e = 0.25 + 0.75 * Math.sin((i / 26) * Math.PI) ** 0.7; for (let j = 0; j <= 8; j++) { const o = i * 9 + j; a.setXYZ(o, m.x + (a.getX(o) - m.x) * e, m.y + (a.getY(o) - m.y) * e, m.z + (a.getZ(o) - m.z) * e); } }
      g.computeVertexNormals();
      return g;
    });
    this.bouche.geometry.dispose();
    const g = new THREE.BufferGeometry();
    const P = [...tubes[0].attributes.position.array, ...tubes[1].attributes.position.array];
    const N = [...tubes[0].attributes.normal.array, ...tubes[1].attributes.normal.array];
    const dec = tubes[0].attributes.position.count;
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setIndex([...tubes[0].index.array, ...[...tubes[1].index.array].map((x) => x + dec)]);
    this.bouche.geometry = g;
    this.dents.visible = ouvert > 0.08;
    const D = [], I = [];
    haut.forEach((h, k) => { D.push(h.x * 0.94, h.y, h.z + 0.0006, bas[k].x * 0.94, bas[k].y, bas[k].z + 0.0006); if (k) { const o = k * 2; I.push(o - 2, o - 1, o, o, o - 1, o + 1); } });
    const gd = new THREE.BufferGeometry();
    gd.setAttribute('position', new THREE.Float32BufferAttribute(D, 3)); gd.setIndex(I); gd.computeVertexNormals();
    this.dents.geometry.dispose(); this.dents.geometry = gd;
  }

  /* ---------- Gestes ---------- */

  // Étapes d'un bras : [durée, [x, y, z], [rx, ry, rz], poing fermé]. x positif = vers l'extérieur.
  geste(cote, etapes) {
    const b = this.bras[cote];
    b.file = etapes.map(([duree, pos, rot, ferme]) => ({
      duree, ferme: !!ferme,
      pos: pos ? V(pos[0] * b.s, pos[1], pos[2]) : b.repos.clone(),
      rot: rot ? new THREE.Euler(rot[0], rot[1] * b.s, rot[2] * b.s) : new THREE.Euler(0.05, -b.s * 0.45, 0),
    }));
    b.debut = null;
  }

  exprimer(h, duree = 1.6) { this.cible = { ...this.base, ...h }; this.finHumeur = this.t + duree; }

  jouer(type) {
    if (this.reflexion) this.reflechir(false);
    switch (type) {
      case 'parole':
        this.geste(1, [[0.22, [0.1, 0.4, 0.44], [0.35, -0.3, 0], 1], [0.1, [0.1, 0.318, 0.45], [0.35, -0.3, 0], 1], [0.1, [0.1, 0.37, 0.45], [0.35, -0.3, 0], 1], [0.1, [0.1, 0.318, 0.45], [0.35, -0.3, 0], 1], [0.4, null]]);
        break;
      case 'suivre':
        this.geste(1, [[0.24, [0.17, 0.35, 0.38], [0.2, -0.25, 0]], [0.3, [0.1, 0.325, 0.53], [0.1, -0.2, 0]], [0.16, [0.1, 0.34, 0.53], [0, -0.2, 0]], [0.45, null]]);
        break;
      case 'miser': case 'relancer':
        for (const c of [0, 1]) this.geste(c, [[0.28, [0.17, 0.36, 0.36], [0.2, -0.15, 0]], [0.32, [0.085, 0.325, 0.545], [0.1, -0.1, 0]], [0.22, [0.1, 0.34, 0.54], [0, -0.1, 0]], [0.5, null]]);
        this.pencheBut = this.def.penche + 0.14; this.finPenche = this.t + 0.9;
        this.exprimer({ sourire: 0.05, colere: 0.45 }, 1.8);
        break;
      case 'coucher':
        this.geste(0, [[0.2, [0.1, 0.35, 0.4], [0.1, -0.1, 0]], [0.18, [0.1, 0.36, 0.53], [-0.4, 0, 0]], [0.5, null]]);
        this.exprimer({ sourire: -0.35 }, 1.4);
        this.pencheBut = this.def.penche - 0.12; this.finPenche = this.t + 60;
        break;
      case 'gagner':
        for (const c of [0, 1]) this.geste(c, [[0.35, [0.22, 0.36, 0.53], [0, 0.25, 0]], [0.6, [0.13, 0.33, 0.36], [0.05, -0.45, 0]], [0.5, null]]);
        this.exprimer({ sourire: 1, ouvert: 0.8, surprise: 0.4 }, 5);
        this.hochement = 1.2;
        break;
      case 'perdre':
        this.exprimer({ sourire: -0.7, colere: 0.25 }, 4);
        this.negation = 1.4;
        this.pencheBut = this.def.penche - 0.08; this.finPenche = this.t + 3;
        break;
      case 'surpris':
        this.exprimer({ surprise: 1, ouvert: 0.35, sourire: 0 }, 1.5);
        break;
      case 'inviter': // « Faites vos jeux » : les deux mains s'ouvrent vers le tapis
        for (const c of [0, 1]) this.geste(c, [[0.4, [0.27, 0.36, 0.42], [-0.1, 0.35, -0.9]], [0.7, [0.29, 0.355, 0.43], [-0.1, 0.4, -1]], [0.5, null]]);
        this.exprimer({ sourire: 0.9, ouvert: 0.5 }, 1.6);
        break;
      case 'retourner':
        for (const c of [0, 1]) this.geste(c, [[0.25, [0.09, 0.33, 0.44], [0.1, -0.1, 0]], [0.25, [0.12, 0.37, 0.46], [-0.3, 0.1, -0.5]], [0.5, null]]);
        break;
      case 'payer':
        this.geste(0, [[0.3, [0.1, 0.34, 0.36], [0.1, 0, 0]], [0.35, [0.18, 0.33, 0.5], [0, 0.2, 0]], [0.5, null]]);
        this.pencheBut = this.def.penche + 0.12; this.finPenche = this.t + 0.8;
        this.exprimer({ sourire: 1, ouvert: 0.5 }, 3);
        this.hochement = 0.9;
        break;
      case 'ramasser':
        for (const c of [0, 1]) this.geste(c, [[0.35, [0.24, 0.335, 0.49], [0, 0.2, 0]], [0.45, [0.1, 0.335, 0.33], [0.05, -0.4, 0]], [0.5, null]]);
        this.pencheBut = this.def.penche + 0.12; this.finPenche = this.t + 0.7;
        this.exprimer({ sourire: 0.1 }, 2);
        break;
      default:
    }
  }

  // Distribue n cartes : la main va au sabot, puis lance vers le tapis.
  distribuer(n) {
    const pas = [];
    for (let k = 0; k < n; k++) pas.push([0.1, [0.37, 0.345, 0.35], [0.1, 0.3, 0]], [0.11, [0.17, 0.34, 0.47], [0, -0.2, 0]]);
    this.geste(1, [...pas, [0.45, null]]);
  }

  reflechir(oui) {
    if (oui === this.reflexion) return;
    this.reflexion = oui;
    if (oui) {
      this.exprimer({ sourire: -0.1, colere: 0.15 }, 60);
      // Main au menton, coude sur la table.
      this.geste(0, [[0.45, [0.045, 0.615, 0.17], [-1.25, 0.5, 0.35], 1], [60, [0.045, 0.62, 0.17], [-1.25, 0.5, 0.35], 1]]);
    } else {
      this.cible = { ...this.base };
      if (this.bras[0].file.length) this.geste(0, [[0.4, null]]);
    }
  }

  manies() {
    // Un tic par caractère : on finit par les reconnaître.
    const bouge = {
      Nadia: () => this.geste(1, [[0.4, [0.065, 0.79, 0.16], [-1.5, 0.3, 0], 1], [0.35, [0.065, 0.8, 0.16], [-1.5, 0.3, 0], 1], [0.5, null]]),
      Marco: () => this.geste(1, Array.from({ length: 6 }, (_, k) => [0.1, [0.2, k % 2 ? 0.312 : 0.332, 0.4], [k % 2 ? 0.02 : 0.24, -0.45, 0]])),
      Lucie: () => { this.roulisBut = Math.random() < 0.5 ? 0.16 : -0.16; this.finRoulis = this.t + 2.2; this.exprimer({ surprise: 0.6, sourire: 0.6 }, 2); },
      Bernard: () => this.geste(1, [[0.45, [0.035, 0.715, 0.19], [-1.35, 0.7, 0], 1], [0.4, [0.075, 0.71, 0.17], [-1.35, 0.6, 0], 1], [0.5, null]]),
      Camille: () => this.geste(0, [[0.45, [0.03, 0.6, 0.17], [-1.2, 0.6, 0.2], 1], [0.5, [0.045, 0.605, 0.17], [-1.2, 0.6, 0.2], 1], [0.5, null]]),
      Inès: () => { this.pencheBut = this.def.penche - 0.13; this.finPenche = this.t + 2.4; this.exprimer({ sourire: 0.8 }, 2); },
    }[this.nom];
    if (!this.bras[1].file.length && !this.reflexion) bouge();
  }

  /* ---------- Chaque image ---------- */

  animer(dt) {
    this.t += dt;
    const t = this.t + this.phase;
    if (this.finHumeur && this.t > this.finHumeur) { this.finHumeur = 0; this.cible = { ...this.base }; }
    if (this.finPenche && this.t > this.finPenche) { this.finPenche = 0; this.pencheBut = this.def.penche; }
    if (this.finRoulis && this.t > this.finRoulis) { this.finRoulis = 0; this.roulisBut = 0; }
    if ((this.manie -= dt) < 0) { this.manie = 7 + Math.random() * 11; this.manies(); }

    this.penche = vers(this.penche, this.pencheBut, 4, dt);
    this.roulis = vers(this.roulis, this.roulisBut, 4, dt);
    const souffle = Math.sin(t * 1.5);
    this.buste.rotation.set(this.penche + souffle * 0.006, Math.sin(t * 0.31) * 0.03, this.roulis * 0.5 + Math.sin(t * 0.43) * 0.012);
    this.buste.scale.set(1, 1 + souffle * 0.0025, 1 + souffle * 0.012);
    this.buste.updateMatrix();

    /* Regard : la tête suit en partie, les yeux font le reste. */
    this.regardLisse.lerp(this.regard, 1 - Math.exp(-5 * dt));
    const r = this.regardLisse;
    const lacet = Math.max(-1.1, Math.min(1.1, Math.atan2(r.x, r.z - 0.05)));
    const tangage = Math.max(-0.45, Math.min(0.7, Math.atan2(0.82 - r.y, Math.hypot(r.x, r.z))));
    this.hochement = Math.max(0, this.hochement - dt); this.negation = Math.max(0, this.negation - dt);
    this.cou.rotation.set(tangage * 0.62 - this.penche * 0.7 + Math.sin(this.hochement * 11) * 0.09 * Math.min(1, this.hochement * 2), lacet * 0.7 + Math.sin(this.negation * 9) * 0.16 * Math.min(1, this.negation * 1.5), this.roulis + Math.sin(t * 0.5) * 0.02, 'YXZ');
    const micro = Math.sin(t * 2.3) * Math.sin(t * 0.7) * 0.03;
    for (const o of this.yeux) o.rotation.set(tangage * 0.38, lacet * 0.3 + micro, 0);

    /* Paupières, sourcils, bouche */
    if ((this.clin -= dt) < -0.13) this.clin = 1.8 + Math.random() * 3.8;
    const ferme = this.clin < 0 ? Math.sin((-this.clin / 0.13) * Math.PI) : 0;
    const h = this.humeur;
    let change = 0;
    for (const k in h) { const a = vers(h[k], this.cible[k] ?? 0, 7, dt); if (k === 'sourire' || k === 'ouvert') change += Math.abs(a - h[k]); h[k] = a; }
    const ouvre = -0.56 - h.surprise * 0.28 + h.colere * 0.22 + Math.max(0, h.sourire) * 0.1 + tangage * 0.3;
    for (const g of this.paupieres) g.rotation.x = ouvre + (0.42 - ouvre) * ferme;
    for (const g of this.sourcils) {
      g.position.y = g.userData.y + h.surprise * 0.009 - h.colere * 0.005;
      g.rotation.z = g.userData.s * (h.colere * 0.42 - Math.max(0, -h.sourire) * 0.3);
    }
    if (change > 0.0015) this.dessinerBouche();

    for (const b of this.bras) this.animerBras(b, dt, t);
  }

  animerBras(b, dt, t) {
    const e = b.file[0];
    if (e) {
      b.debut ??= { pos: b.pos.clone(), q: new THREE.Quaternion().setFromEuler(b.rot), t: 0 };
      if (e.ferme !== b.ferme && b.debut.t > e.duree * 0.3) { b.ferme = e.ferme; b.paume.geometry = geometrieMain(b.s, b.ferme); }
      b.debut.t += dt;
      const u = lisser(Math.min(1, b.debut.t / Math.min(e.duree, 0.6)));
      b.pos.lerpVectors(b.debut.pos, e.pos, u);
      b.rot.setFromQuaternion(b.debut.q.clone().slerp(new THREE.Quaternion().setFromEuler(e.rot), u));
      if (b.debut.t >= e.duree) { b.file.shift(); b.debut = null; }
    }
    const epaule = b.epaule.clone().applyMatrix4(this.buste.matrix);
    const but = b.pos.clone();
    // Une main au visage suit la tête quand le buste bouge.
    if (but.y > 0.5) but.z += Math.sin(this.penche) * 0.55;
    but.y += Math.sin(t * 1.5) * 0.001;
    const axe = but.clone().sub(epaule);
    const dist = Math.min(axe.length(), (BRAS + AVANT) * 0.995);
    axe.normalize();
    const a = (BRAS * BRAS - AVANT * AVANT + dist * dist) / (2 * dist);
    const haut = Math.sqrt(Math.max(0, BRAS * BRAS - a * a));
    const pole = V(b.s * 0.75, -0.62, -0.35);
    pole.addScaledVector(axe, -pole.dot(axe)).normalize();
    const coude = epaule.clone().addScaledVector(axe, a).addScaledVector(pole, haut);
    if (coude.y < 0.3 && coude.z > 0.2) coude.y = 0.3;
    const poignet = epaule.clone().addScaledVector(axe, dist);
    entre(b.haut, epaule, coude);
    entre(b.avant, coude, poignet);
    const dir = poignet.clone().sub(coude).normalize();
    b.poignet.quaternion.setFromUnitVectors(V(0, 0, 1), dir);
    if (this.def.retrousse) b.poignet.position.copy(coude).addScaledVector(dir, 0.035);
    else b.poignet.position.copy(poignet).addScaledVector(dir, -0.004);
    b.paume.position.copy(poignet).addScaledVector(dir, 0.012);
    b.paume.rotation.copy(b.rot);
  }

  dispose() {
    this.groupe.traverse((o) => { if (o.isMesh) { if (!Object.values(cacheMains).includes(o.geometry)) o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } });
  }
}

const HAUT = V(0, 1, 0);
function entre(mesh, a, b) {
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(HAUT, b.clone().sub(a).normalize());
}

const pastille = () => sculpter((x, y, z) => pave(x, y, z, 0, 0, 0, 0.026, 0.008, 0.002, 0.0015), [-0.03, -0.012, -0.005], [0.03, 0.012, 0.005], 0.002);

// Avant-bras : tube arrondi qui s'affine de la base (coude) vers le bout (poignet).
function cone(ra, rb, l) {
  const pts = [];
  for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(0.0001, ra * Math.sin(a)), -l / 2 - ra * Math.cos(a))); }
  for (let k = 1; k < 8; k++) { const u = k / 8; pts.push(new THREE.Vector2(ra + (rb - ra) * u + 0.004 * Math.sin(u * Math.PI), -l / 2 + l * u)); }
  for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(0.0001, rb * Math.cos(a)), l / 2 + rb * Math.sin(a) * 0.6)); }
  return new THREE.LatheGeometry(pts, 22);
}
