import * as THREE from 'three';

// Petit atelier de sculpture : on décrit une forme par sa distance (négatif = dedans), on fond les volumes
// entre eux, puis on en tire un maillage lisse. C'est ce qui donne des visages arrondis sans aucun fichier 3D.

export const fondre = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
export const creuser = (a, b, k) => {
  const h = Math.max(k - Math.abs(a + b), 0) / k;
  return Math.max(a, -b) + h * h * k * 0.25;
};
export const couper = Math.max;

export function boule(x, y, z, cx, cy, cz, r) {
  return Math.hypot(x - cx, y - cy, z - cz) - r;
}
export function oeuf(x, y, z, cx, cy, cz, rx, ry, rz) {
  const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz;
  const k0 = Math.hypot(a, b, c);
  const k1 = Math.hypot(a / rx, b / ry, c / rz);
  return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
}
// Segment épais, de rayon ra au départ et rb à l'arrivée.
export function boudin(x, y, z, ax, ay, az, bx, by, bz, ra, rb = ra) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const px = x - ax, py = y - ay, pz = z - az;
  const t = Math.max(0, Math.min(1, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)));
  return Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - (ra + (rb - ra) * t);
}
export function pave(x, y, z, cx, cy, cz, hx, hy, hz, r) {
  const a = Math.abs(x - cx) - hx + r, b = Math.abs(y - cy) - hy + r, c = Math.abs(z - cz) - hz + r;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r;
}

// Maillage « surface nets » de la forme f dans la boîte [min, max], avec des mailles de taille `pas`.
// Sur un petit écran, des mailles 1,45 fois plus grosses : deux fois moins de triangles, sans différence visible.
const FINESSE = Math.min(innerWidth, innerHeight) < 600 ? 1.45 : 1;

export function sculpter(f, min, max, pas) {
  pas *= FINESSE;
  const nx = Math.ceil((max[0] - min[0]) / pas) + 1;
  const ny = Math.ceil((max[1] - min[1]) / pas) + 1;
  const nz = Math.ceil((max[2] - min[2]) / pas) + 1;
  const v = new Float32Array(nx * ny * nz).fill(1);
  const id = (i, j, k) => i + nx * (j + ny * k);
  // On ne calcule finement que près de la surface : une mesure grossière par bloc de 4 suffit pour écarter le reste.
  const B = 4, garde = pas * B * 1.35;
  for (let k0 = 0; k0 < nz; k0 += B) for (let j0 = 0; j0 < ny; j0 += B) for (let i0 = 0; i0 < nx; i0 += B) {
    const m = f(min[0] + (i0 + 1.5) * pas, min[1] + (j0 + 1.5) * pas, min[2] + (k0 + 1.5) * pas);
    const loin = Math.abs(m) > garde;
    for (let k = k0; k < Math.min(k0 + B, nz); k++) for (let j = j0; j < Math.min(j0 + B, ny); j++) for (let i = i0; i < Math.min(i0 + B, nx); i++) {
      v[id(i, j, k)] = loin ? m : f(min[0] + i * pas, min[1] + j * pas, min[2] + k * pas);
    }
  }
  const sommet = new Int32Array(nx * ny * nz).fill(-1);
  const pos = [];
  const tri = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let dedans = 0;
    for (let c = 0; c < 8; c++) if (v[id(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))] < 0) dedans++;
    if (dedans === 0 || dedans === 8) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (let c = 0; c < 8; c++) for (let axe = 0; axe < 3; axe++) {
      if (c & (1 << axe)) continue;
      const d = c | (1 << axe);
      const a = v[id(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))];
      const b = v[id(i + (d & 1), j + ((d >> 1) & 1), k + (d >> 2))];
      if (a < 0 === b < 0) continue;
      const t = a / (a - b);
      sx += (c & 1) + (axe === 0 ? t : 0);
      sy += ((c >> 1) & 1) + (axe === 1 ? t : 0);
      sz += (c >> 2) + (axe === 2 ? t : 0);
      n++;
    }
    sommet[id(i, j, k)] = pos.length / 3;
    pos.push(min[0] + (i + sx / n) * pas, min[1] + (j + sy / n) * pas, min[2] + (k + sz / n) * pas);
  }
  const face = (a, b, c, d, inverse) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (inverse) tri.push(a, c, b, a, d, c); else tri.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = v[id(i, j, k)] < 0;
    if (a !== v[id(i + 1, j, k)] < 0) face(sommet[id(i, j - 1, k - 1)], sommet[id(i, j, k - 1)], sommet[id(i, j, k)], sommet[id(i, j - 1, k)], !a);
    if (a !== v[id(i, j + 1, k)] < 0) face(sommet[id(i - 1, j, k - 1)], sommet[id(i - 1, j, k)], sommet[id(i, j, k)], sommet[id(i, j, k - 1)], !a);
    if (a !== v[id(i, j, k + 1)] < 0) face(sommet[id(i - 1, j - 1, k)], sommet[id(i, j - 1, k)], sommet[id(i, j, k)], sommet[id(i - 1, j, k)], !a);
  }
  // Normales prises dans la forme elle-même, pas dans les facettes : la surface paraît lisse même avec peu de mailles.
  const nor = new Float32Array(pos.length);
  const e = pas * 0.6;
  for (let q = 0; q < pos.length; q += 3) {
    const x = pos[q], y = pos[q + 1], z = pos[q + 2];
    const gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e);
    const l = Math.hypot(gx, gy, gz) || 1;
    nor[q] = gx / l; nor[q + 1] = gy / l; nor[q + 2] = gz / l;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setIndex(tri);
  return g;
}
