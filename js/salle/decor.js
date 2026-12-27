import * as THREE from 'three';
import { dessinerSigne, texture } from './objets.js';
import { pave, sculpter } from './sculpture.js';

export const SOL = -0.75; // le tapis est à y = 0
const bruit = (g, l, h, n, clair, sombre) => { for (let k = 0; k < n; k++) { g.fillStyle = Math.random() < 0.5 ? clair : sombre; g.fillRect(Math.random() * l, Math.random() * h, 1 + Math.random() * 1.5, 1 + Math.random() * 1.5); } };

function parquet() {
  const t = texture(1024, 1024, (g) => {
    const L = 128, H = 1024 / 8;
    for (let j = 0; j < 8; j++) for (let i = -1; i < 3; i++) {
      const x = i * L * 4 + (j % 2) * L * 2, teinte = 20 + Math.random() * 6, lum = 17 + Math.random() * 8;
      g.fillStyle = `hsl(${teinte} 42% ${lum}%)`; g.fillRect(x, j * H, L * 4, H);
      g.strokeStyle = 'rgba(0,0,0,.16)';
      for (let k = 0; k < 16; k++) { const y = j * H + Math.random() * H; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 150, y + 7, x + 330, y - 7, x + 512, y + 3); g.stroke(); }
      g.strokeStyle = '#120a06'; g.lineWidth = 3; g.strokeRect(x, j * H, L * 4, H); g.lineWidth = 1;
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4);
  return t;
}

const ellipse = (a, b, trou = 0) => {
  const s = new THREE.Shape(); s.absellipse(0, 0, a, b, 0, Math.PI * 2);
  if (trou) { const h = new THREE.Path(); h.absellipse(0, 0, a - trou, b - trou, 0, Math.PI * 2, true); s.holes.push(h); }
  return s;
};

export function construireTable(a, b) {
  const t = new THREE.Group();
  const feutre = texture(1024, 1024, (g, l, h) => {
    g.fillStyle = '#1f6b50'; g.fillRect(0, 0, l, h);
    bruit(g, l, h, 60000, 'rgba(255,255,255,.045)', 'rgba(0,0,0,.07)');
    g.strokeStyle = '#8cc3aa'; g.lineWidth = 5;
    g.beginPath(); g.ellipse(l / 2, h / 2, l * 0.355, h * 0.3, 0, 0, 7); g.stroke();
    g.lineWidth = 2; g.beginPath(); g.ellipse(l / 2, h / 2, l * 0.343, h * 0.286, 0, 0, 7); g.stroke();
  });
  const gt = new THREE.ShapeGeometry(ellipse(a, b), 96);
  { const p = gt.attributes.position, u = gt.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / (2 * a) + 0.5, p.getY(i) / (2 * b) + 0.5); }
  const tapis = new THREE.Mesh(gt, new THREE.MeshPhysicalMaterial({ map: feutre, roughness: 0.97, sheen: 0.5, sheenRoughness: 0.7, sheenColor: new THREE.Color('#6fc2a0') }));
  tapis.rotation.x = -Math.PI / 2; tapis.receiveShadow = true;
  t.add(tapis);

  // Bourrelet de cuir, puis chant en bois.
  const anneau = (rx, rz, r, y, matiere, aplat = 1) => {
    const n = 180, m = 18, P = [], I = [];
    for (let i = 0; i <= n; i++) {
      const o = (i / n) * Math.PI * 2, cx = Math.cos(o) * rx, cz = Math.sin(o) * rz;
      const nx = Math.cos(o) / rx, nz = Math.sin(o) / rz, l = Math.hypot(nx, nz);
      for (let j = 0; j <= m; j++) { const f = (j / m) * Math.PI * 2; P.push(cx + (nx / l) * Math.cos(f) * r, y + Math.sin(f) * r * aplat, cz + (nz / l) * Math.cos(f) * r); if (i && j) { const k = i * (m + 1) + j; I.push(k - m - 2, k - m - 1, k, k - m - 2, k, k - 1); } }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    const o = new THREE.Mesh(g, matiere); o.castShadow = o.receiveShadow = true; t.add(o); return o;
  };
  const cuir = new THREE.MeshPhysicalMaterial({ color: '#3a1f16', roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.5, side: THREE.DoubleSide });
  const bois = new THREE.MeshPhysicalMaterial({ color: '#6b3a1d', roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.3, side: THREE.DoubleSide });
  anneau(a + 0.06, b + 0.06, 0.068, -0.012, cuir, 0.45);
  anneau(a + 0.125, b + 0.125, 0.026, -0.025, bois, 1.3);
  anneau(a + 0.002, b + 0.002, 0.006, 0.002, new THREE.MeshStandardMaterial({ color: '#c79a46', metalness: 0.9, roughness: 0.35, side: THREE.DoubleSide }));
  const plateau = new THREE.Mesh(new THREE.ExtrudeGeometry(ellipse(a + 0.12, b + 0.12), { depth: 0.07, bevelEnabled: false, curveSegments: 96 }), bois);
  plateau.rotation.x = -Math.PI / 2; plateau.position.y = -0.1; plateau.castShadow = true; t.add(plateau);
  const pied = new THREE.Mesh(new THREE.LatheGeometry([[0.34, 0], [0.34, 0.05], [0.16, 0.1], [0.11, 0.3], [0.15, 0.48], [0.24, 0.64], [0.3, 0.66]].map(([x, y]) => new THREE.Vector2(x, y)), 40), bois);
  pied.position.y = SOL; pied.scale.x = a / b; pied.castShadow = true; t.add(pied);
  return t;
}

let gDossier;
export function chaise() {
  const c = new THREE.Group();
  const cuir = new THREE.MeshPhysicalMaterial({ color: '#5b2a1f', roughness: 0.45, clearcoat: 0.2 });
  const bois = new THREE.MeshStandardMaterial({ color: '#2b180f', roughness: 0.5 });
  gDossier ??= sculpter((x, y, z) => { const c1 = z + 1.1 * x * x; return pave(x, y, c1, 0, 0.36, -0.2, 0.215, 0.22, 0.034, 0.033) + 0.0035 * (Math.max(0, Math.cos(x * 62)) ** 24 + Math.max(0, Math.cos((y - 0.36) * 45)) ** 24); }, [-0.26, 0.1, -0.33], [0.26, 0.62, -0.13], 0.0105);
  const d = new THREE.Mesh(gDossier, cuir); d.castShadow = d.receiveShadow = true; c.add(d);
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.21, 0.07, 32), cuir); s.position.y = -0.02; s.castShadow = true; c.add(s);
  for (const [x, z] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.14], [0.15, 0.14]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.013, 0.44, 10), bois); p.position.set(x, -0.25, z); p.castShadow = true; c.add(p); }
  return c;
}

export function construirePiece() {
  const s = new THREE.Group();
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshStandardMaterial({ map: parquet(), roughness: 0.5 }));
  sol.rotation.x = -Math.PI / 2; sol.position.set(0, SOL, -1); sol.receiveShadow = true; s.add(sol);
  const tapis = new THREE.Mesh(new THREE.CircleGeometry(1, 72), new THREE.MeshStandardMaterial({ roughness: 1, map: texture(1024, 1024, (g) => {
    g.fillStyle = '#4b1b20'; g.fillRect(0, 0, 1024, 1024); bruit(g, 1024, 1024, 50000, 'rgba(255,220,180,.06)', 'rgba(0,0,0,.12)');
    for (const [r, w, c] of [[486, 22, '#b98a4a'], [440, 6, '#b98a4a'], [330, 4, '#8c5a3a']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(512, 512, r, 0, 7); g.stroke(); }
    g.fillStyle = '#b98a4a'; for (let k = 0; k < 32; k++) { g.save(); g.translate(512, 512); g.rotate(k * Math.PI / 16); dessinerSigne(g, k % 4, -18, -404, 36); g.restore(); }
  }) }));
  tapis.rotation.x = -Math.PI / 2; tapis.scale.set(2.7, 2.15, 1); tapis.position.set(0, SOL + 0.004, -0.2); tapis.receiveShadow = true; s.add(tapis);

  const Z = -3.0;
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.4), new THREE.MeshStandardMaterial({ roughness: 0.95, map: texture(1024, 512, (g) => {
    g.fillStyle = '#243f3a'; g.fillRect(0, 0, 1024, 512); g.fillStyle = 'rgba(190,160,95,.16)';
    for (let i = 0; i < 26; i++) for (let j = 0; j < 9; j++) dessinerSigne(g, (i + j) % 4, i * 40 + (j % 2) * 20, j * 58 + 12, 18);
  }) }));
  mur.position.set(0, SOL + 1.7, Z); s.add(mur);
  const boiserie = new THREE.MeshStandardMaterial({ color: '#4a2817', roughness: 0.48 });
  const boite = (l, h, p, x, y, z, m = boiserie) => { const o = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; s.add(o); return o; };
  boite(12, 0.95, 0.05, 0, SOL + 0.475, Z + 0.03);
  boite(12, 0.05, 0.12, 0, SOL + 0.97, Z + 0.06); boite(12, 0.13, 0.09, 0, SOL + 0.065, Z + 0.06);
  const clair = new THREE.MeshStandardMaterial({ color: '#5d3520', roughness: 0.45 });
  for (let k = -7; k <= 7; k++) boite(0.56, 0.6, 0.03, k * 0.74, SOL + 0.52, Z + 0.065, clair);

  // Le bar : comptoir, étagères et bouteilles éclairées par derrière.
  boite(2.5, 1.02, 0.42, 0, SOL + 0.51, Z + 0.62, new THREE.MeshStandardMaterial({ color: '#3a1f12', roughness: 0.4 }));
  boite(2.7, 0.05, 0.54, 0, SOL + 1.045, Z + 0.62, new THREE.MeshPhysicalMaterial({ color: '#7a4526', roughness: 0.25, clearcoat: 0.7 }));
  for (let k = -2; k <= 2; k++) boite(0.4, 0.62, 0.025, k * 0.48, SOL + 0.52, Z + 0.84, clair);
  const fond = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.1), new THREE.MeshBasicMaterial({ map: texture(256, 128, (g) => { const d = g.createRadialGradient(128, 80, 6, 128, 64, 150); d.addColorStop(0, '#e8a451'); d.addColorStop(0.55, '#8a4a1e'); d.addColorStop(1, '#2b150b'); g.fillStyle = d; g.fillRect(0, 0, 256, 128); }) }));
  fond.position.set(0, SOL + 1.75, Z + 0.035); s.add(fond);
  for (const y of [1.32, 1.78]) boite(2.3, 0.03, 0.2, 0, SOL + y, Z + 0.13);
  const profil = [[0, 0], [0.036, 0], [0.038, 0.012], [0.038, 0.16], [0.03, 0.2], [0.013, 0.225], [0.012, 0.3], [0.016, 0.302], [0.016, 0.315], [0, 0.315]].map(([x, y]) => new THREE.Vector2(x, y));
  const gB = new THREE.LatheGeometry(profil, 18);
  const verre = new THREE.InstancedMesh(gB, new THREE.MeshPhysicalMaterial({ roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.86 }), 44);
  const teintes = ['#2f6b3f', '#7a3412', '#c98a2a', '#1f3f5c', '#7c1f2b', '#d8d2bf'], m = new THREE.Matrix4();
  for (let k = 0; k < 44; k++) { const e = 0.82 + ((k * 37) % 10) / 28; m.makeScale(e, e * (0.9 + ((k * 13) % 7) / 30), e).setPosition(-1.06 + (k % 22) * 0.101, SOL + (k < 22 ? 1.335 : 1.795), Z + 0.14); verre.setMatrixAt(k, m); verre.setColorAt(k, new THREE.Color(teintes[(k * 7 + (k >> 2)) % 6])); }
  s.add(verre);

  const cadreOr = new THREE.MeshStandardMaterial({ color: '#b98a4a', metalness: 0.7, roughness: 0.4 });
  [[-2.35, 0], [-1.72, 1], [1.72, 2], [2.35, 3]].forEach(([x, signe]) => {
    boite(0.46, 0.6, 0.03, x, SOL + 1.62, Z + 0.03, cadreOr);
    const im = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.54), new THREE.MeshStandardMaterial({ roughness: 0.8, map: texture(200, 270, (g) => { g.fillStyle = '#ece6d6'; g.fillRect(0, 0, 200, 270); g.fillStyle = signe === 1 || signe === 2 ? '#a3262f' : '#1c2622'; dessinerSigne(g, signe, 40, 75, 120); }) }));
    im.position.set(x, SOL + 1.62, Z + 0.048); s.add(im);
  });
  const lueur = texture(128, 128, (g) => { const d = g.createRadialGradient(64, 64, 2, 64, 64, 64); d.addColorStop(0, 'rgba(255,196,110,.75)'); d.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = d; g.fillRect(0, 0, 128, 128); });
  for (const x of [-2.04, 2.04, -3.3, 3.3]) {
    const g = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 0.13, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd9a0', side: THREE.DoubleSide })); g.position.set(x, SOL + 1.68, Z + 0.12); s.add(g);
    const h = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ map: lueur, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); h.position.set(x, SOL + 1.68, Z + 0.07); s.add(h);
  }
  return s;
}

// Reflets : une pièce sombre avec une suspension chaude, une fenêtre froide et un comptoir éclairé.
export function environnement(rendu) {
  const s = new THREE.Scene();
  s.background = new THREE.Color('#1a1512');
  const plaque = (c, i, l, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  plaque('#ffd9a8', 9, 2.4, 1.6, 0, 4, 0.5); plaque('#ffe9cf', 3.4, 3, 2, 2, 2.4, 4); plaque('#9cc0ff', 2.4, 1.6, 2.4, -4.5, 1.8, -1); plaque('#ffb060', 2, 3, 1, 0, 1, -4.6); plaque('#3a2417', 1, 12, 12, 0, -3, 0);
  const g = new THREE.PMREMGenerator(rendu), t = g.fromScene(s, 0.03).texture;
  g.dispose();
  return t;
}

/* ---------- Table du croupier, en demi-lune ---------- */

// Tour de la table : bord droit côté croupier (z = arriere), arrondi côté joueur (z = avant).
function contour(a, arriere, avant) {
  const s = new THREE.Shape(), m = arriere + 0.3, r = 0.1;
  s.moveTo(-a + r, arriere); s.lineTo(a - r, arriere); s.quadraticCurveTo(a, arriere, a, arriere + r); s.lineTo(a, m);
  s.absellipse(0, m, a, avant - m, 0, Math.PI, false);
  s.lineTo(-a, arriere + r); s.quadraticCurveTo(-a, arriere, -a + r, arriere);
  return s;
}

export function construireDemiLune(a, arriere, avant, imprimer) {
  const t = new THREE.Group(), forme = contour(a, arriere, avant), P = avant - arriere, D = 1100;
  const feutre = texture(Math.round(2 * a * D), Math.round(P * D), (g, l, h) => {
    g.fillStyle = '#1c5f49'; g.fillRect(0, 0, l, h);
    bruit(g, l, h, 90000, 'rgba(255,255,255,.045)', 'rgba(0,0,0,.07)');
    // Le dessin se fait en mètres, comme la salle.
    g.save(); g.scale(D, D); g.translate(a, -arriere); imprimer(g); g.restore();
  });
  const surface = new THREE.ShapeGeometry(forme, 64);
  { const p = surface.attributes.position, u = surface.attributes.uv, I = surface.index.array;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getY(i); u.setXY(i, x / (2 * a) + 0.5, 1 - (z - arriere) / P); p.setXYZ(i, x, 0, z); }
    for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]];
    surface.computeVertexNormals(); }
  const tapis = new THREE.Mesh(surface, new THREE.MeshPhysicalMaterial({ map: feutre, roughness: 0.97, sheen: 0.4, sheenRoughness: 0.7, sheenColor: new THREE.Color('#6fc2a0') }));
  tapis.receiveShadow = true; t.add(tapis);

  const pts = forme.getSpacedPoints(260).slice(0, -1), n = pts.length;
  const normales = pts.map((_, i) => { const u = pts[(i + 1) % n].clone().sub(pts[(i - 1 + n) % n]).normalize(); return new THREE.Vector2(u.y, -u.x); });
  const anneau = (dehors, r, y, matiere, aplat) => {
    const m = 18, S = [], I = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const p = pts[i % n], v = normales[i % n], f = (j / m) * Math.PI * 2, e = dehors + Math.cos(f) * r;
      S.push(p.x + v.x * e, y + Math.sin(f) * r * aplat, p.y + v.y * e);
      if (i && j) { const k = i * (m + 1) + j; I.push(k - m - 2, k - m - 1, k, k - m - 2, k, k - 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(S, 3)); g.setIndex(I); g.computeVertexNormals();
    const o = new THREE.Mesh(g, matiere); o.castShadow = o.receiveShadow = true; t.add(o);
  };
  const cuir = new THREE.MeshPhysicalMaterial({ color: '#2a1a16', roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.5, side: THREE.DoubleSide });
  const bois = new THREE.MeshPhysicalMaterial({ color: '#6b3a1d', roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.3, side: THREE.DoubleSide });
  anneau(0.055, 0.06, -0.012, cuir, 0.45);
  anneau(0.115, 0.024, -0.025, bois, 1.3);
  anneau(0.002, 0.005, 0.002, new THREE.MeshStandardMaterial({ color: '#c79a46', metalness: 0.9, roughness: 0.35, side: THREE.DoubleSide }), 1);
  const dessous = new THREE.Mesh(new THREE.ExtrudeGeometry(contour(a + 0.1, arriere - 0.1, avant + 0.1), { depth: 0.12, bevelEnabled: false, curveSegments: 64 }), bois);
  dessous.rotation.x = Math.PI / 2; dessous.position.y = -0.035; dessous.castShadow = true; t.add(dessous);
  const pied = new THREE.Mesh(new THREE.LatheGeometry([[0.34, 0], [0.34, 0.05], [0.16, 0.1], [0.11, 0.3], [0.15, 0.48], [0.24, 0.6]].map(([x, y]) => new THREE.Vector2(x, y)), 40), bois);
  pied.position.y = SOL; pied.castShadow = true; t.add(pied);
  return t;
}

// Caisse de jetons devant le croupier : les jetons y sont couchés, par couleur.
export function caisse(lots, x, z) {
  const g = new THREE.Group(), bois = new THREE.MeshStandardMaterial({ color: '#23150e', roughness: 0.45 });
  const L = 0.4, P = 0.13;
  for (const [l, h, p, dx, dz] of [[L + 0.03, 0.012, P + 0.03, 0, 0], [L + 0.03, 0.03, 0.012, 0, P / 2 + 0.01], [L + 0.03, 0.03, 0.012, 0, -P / 2 - 0.01], [0.012, 0.03, P + 0.03, L / 2 + 0.01, 0], [0.012, 0.03, P + 0.03, -L / 2 - 0.01, 0]]) {
    const o = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), bois); o.position.set(dx, h / 2, dz); o.castShadow = o.receiveShadow = true; g.add(o);
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), un = new THREE.Vector3(1, 1, 1);
  lots.forEach((lot, k) => {
    const n = 13, o = new THREE.InstancedMesh(lot.geometry, lot.material, n);
    for (let i = 0; i < n; i++) o.setMatrixAt(i, m.compose(new THREE.Vector3(-0.156 + k * 0.078, 0.034, -P / 2 + 0.008 + i * 0.0094), q.setFromEuler(new THREE.Euler(Math.PI / 2, i * 1.3, 0)), un));
    o.castShadow = o.receiveShadow = true; g.add(o);
  });
  g.position.set(x, 0, z);
  return g;
}

// Sabot : la boîte d'où sortent les cartes, ouverture vers -x.
export function sabot(dos) {
  const g = new THREE.Group(), noir = new THREE.MeshPhysicalMaterial({ color: '#17151a', roughness: 0.25, clearcoat: 0.8 });
  const s = new THREE.Shape(); s.moveTo(0.13, 0); s.lineTo(-0.1, 0); s.lineTo(-0.055, 0.085); s.lineTo(0.13, 0.12); s.closePath();
  const c = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.115, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 3 }), noir);
  c.position.z = -0.0575; c.castShadow = c.receiveShadow = true; g.add(c);
  const carte = new THREE.Mesh(new THREE.PlaneGeometry(0.095, 0.07), new THREE.MeshStandardMaterial({ map: dos, roughness: 0.5, side: THREE.DoubleSide }));
  carte.position.set(-0.088, 0.045, 0); carte.rotation.order = 'ZYX'; carte.rotation.set(0, -Math.PI / 2, -0.49); g.add(carte);
  return g;
}
