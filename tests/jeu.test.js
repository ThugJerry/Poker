import test from 'node:test';
import assert from 'node:assert/strict';
import { hasardGraine, lire, melanger, paquet } from '../js/cartes.js';
import { categorie, cinqMeilleures, decrire, evaluer, pourquoiBat } from '../js/mains.js';
import { chances } from '../js/chances.js';
import { centile } from '../js/depart.js';
import { dangers, tirages } from '../js/decision.js';
import { Partie } from '../js/partie.js';

const h = (t) => evaluer(lire(t));

test('les 2 598 960 mains de 5 cartes se répartissent comme le dit la théorie', () => {
  const n = new Array(9).fill(0), m = new Array(5);
  for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) for (let c = b + 1; c < 52; c++)
    for (let d = c + 1; d < 52; d++) for (let e = d + 1; e < 52; e++) {
      m[0] = a; m[1] = b; m[2] = c; m[3] = d; m[4] = e;
      n[categorie(evaluer(m))]++;
    }
  assert.deepEqual(n, [1302540, 1098240, 123552, 54912, 10200, 5108, 3744, 624, 40]);
});

test('sur 7 cartes, la note est celle de la meilleure main de 5', () => {
  const hasard = hasardGraine(1);
  for (let k = 0; k < 20000; k++) {
    const m = melanger(paquet(), hasard).slice(0, 7);
    assert.equal(evaluer(cinqMeilleures(m)), evaluer(m));
  }
});

test('comparaisons et noms', () => {
  assert.ok(h('Ah 2d 3c 4s 5h') < h('2d 3c 4s 5h 6d'), "la suite à l'As bas est la plus petite");
  assert.ok(h('Ah Ad Kc 9s 5h') > h('Ac As Qc 9d 5d'));
  assert.equal(h('Ah Kd Qc Js Th 2c 3c'), h('As Kc Qd Jd Ts 2h 3h'));
  assert.equal(decrire(h('Kh Kd Ks 7c 7d')), 'Full aux Rois par les 7');
  assert.equal(decrire(h('Ah Kh Qh Jh Th')), 'Quinte flush royale');
  assert.equal(decrire(h('Qh Jd Tc 9s 8h')), 'Suite à la Dame');
  assert.equal(pourquoiBat(h('Ah Ad Kc Ks 5h'), h('Ac As Qc 9d 5d')), 'Deux paires battent une paire.');
  assert.match(pourquoiBat(h('Ah Ad Kc 9s 5h'), h('Ac As Qc 9d 5d')), /kicker.*Roi contre Dame/);
});

test('chances connues', () => {
  const g = hasardGraine(2);
  const libre = { part: 1, force: 0 };
  assert.ok(Math.abs(chances(lire('Ah Ad'), [], [libre], 40000, g) - 0.852) < 0.01);
  assert.ok(Math.abs(chances(lire('7h 2d'), [], [libre], 40000, g) - 0.346) < 0.01);
  assert.equal(chances(lire('Ah Kh'), lire('Qh Jh Th 2c 3d'), [libre, libre], 500, g), 1);
  const serre = chances(lire('Th Td'), [], [{ part: 0.03, force: 0 }], 20000, g);
  assert.ok(serre < 0.4, `contre les 3 % meilleures mains, 10-10 est derrière (${serre})`);
});

test('mains de départ, tirages, dangers', () => {
  assert.ok(centile(...lire('Ah Ad')) < 0.005);
  assert.equal(centile(...lire('3h 2d')), 1);
  assert.equal(tirages(lire('Ah 9h'), lire('Kh 4h 2c')).couleur, 9);
  assert.equal(tirages(lire('9h 8d'), lire('7c 6s 2h')).suite, 8);
  assert.equal(tirages(lire('9h 8d'), lire('Tc 6s 2h')).suite, 4);
  assert.deepEqual(dangers(lire('Ah 2h 3h Ad')), { couleur: 3, paire: true, voisines: 3 });
});

const table = (...jetons) => new Partie(jetons.map((j, i) => ({ nom: `J${i}`, jetons: j })), { hasard: hasardGraine(3) });
// Paquet truqué : les cartes sont tirées par la fin.
function truque(ordre) {
  const debut = lire(ordre);
  return [...paquet().filter((c) => !debut.includes(c)), ...debut.reverse()];
}

test('à deux, le bouton paie la petite blinde et parle en premier', () => {
  const p = table(1000, 1000);
  p.demarrer();
  assert.equal(p.iPetite, p.bouton);
  assert.equal(p.aJouer, p.bouton);
  p.agir('suivre');
  assert.equal(p.aJouer, p.iGrosse, 'la grosse blinde garde son option');
  p.agir('parole');
  p.avancer();
  assert.equal(p.tableau.length, 3);
  assert.equal(p.aJouer, p.iGrosse, 'après le flop, le bouton parle en dernier');
});

test('pots secondaires : le petit tapis ne gagne que ce qu’il a couvert', () => {
  const p = table(100, 300, 1000);
  p.bouton = 2;
  // bouton = J0 ; distribution J1, J2, J0
  p.demarrer(truque('Kh Qh Ah Kd Qd Ad 2c 7s 8d 3h 4c'));
  assert.equal(p.bouton, 0);
  p.agir('relancer', 100);
  p.agir('relancer', 300);
  p.agir('suivre');
  assert.equal(p.aJouer, -1);
  while (!p.finie) p.avancer();
  assert.deepEqual(p.joueurs.map((j) => j.jetons), [300, 400, 700]);
});

test('la part non payée d’un tapis revient à son auteur', () => {
  const p = table(1000, 50);
  p.bouton = 1;
  p.demarrer();
  p.agir('relancer', 1000);
  p.agir('suivre');
  while (!p.finie) p.avancer();
  assert.equal(p.resultat.total, 100);
  assert.equal(p.joueurs[0].jetons + p.joueurs[1].jetons, 1050);
});

test('un tapis trop court ne rouvre pas les enchères', () => {
  const p = table(1000, 1000, 130);
  p.bouton = 2;
  p.demarrer(); // bouton J0, petite J1, grosse J2
  p.agir('relancer', 100);
  p.agir('suivre');
  p.agir('relancer', 130);
  assert.equal(p.aJouer, 0);
  assert.equal(p.droits().peutRelancer, false);
  assert.equal(p.droits().aPayer, 30);
});

test('60 000 mains au hasard : aucun jeton créé ni perdu, aucune partie bloquée', () => {
  const g = hasardGraine(4);
  for (let m = 0; m < 60000; m++) {
    const n = 2 + Math.floor(g() * 5);
    const p = new Partie(Array.from({ length: n }, () => ({ jetons: 1 + Math.floor(g() * 400) })), { hasard: g });
    const avant = p.joueurs.reduce((s, j) => s + j.jetons, 0);
    p.demarrer();
    let pas = 0;
    while (!p.finie) {
      assert.ok(pas++ < 400);
      if (p.aJouer < 0) { p.avancer(); continue; }
      const d = p.droits();
      const x = g();
      if (d.peutRelancer && x < 0.3) p.agir('relancer', d.min + Math.floor(g() * g() * (d.max - d.min + 1)));
      else if (d.gratuit) p.agir('parole');
      else p.agir(x < 0.5 ? 'coucher' : 'suivre');
    }
    assert.equal(p.joueurs.reduce((s, j) => s + j.jetons, 0), avant);
    assert.ok(p.joueurs.every((j) => j.jetons >= 0));
  }
});

const { deciderPro, enPosition } = await import('../js/pro.js');
const { conseiller } = await import('../js/coach.js');
const { TECHNIQUES, TECHNIQUE_DE } = await import('../js/techniques.js');

// Place des joueurs après le flop, avec des cartes choisies.
function situation({ moi, tableau, styles, bouton = 0, agresseur = -1, mise = 0 }) {
  const p = new Partie([{ nom: 'Toi', jetons: 1000 }, ...styles.map((style, k) => ({ nom: `J${k}`, style, jetons: 1000 }))], { hasard: hasardGraine(5) });
  p.bouton = (bouton - 1 + p.joueurs.length) % p.joueurs.length;
  p.demarrer();
  while (p.aJouer >= 0) p.agir(p.droits().gratuit ? 'parole' : 'suivre');
  p.avancer();
  p.tableau = lire(tableau);
  p.tour = { 3: 'flop', 4: 'turn', 5: 'river' }[p.tableau.length];
  p.joueurs[0].cartes = lire(moi);
  p.agresseur = agresseur;
  while (p.aJouer !== 0) {
    if (mise && !p.miseMax) p.agir('relancer', mise); else p.agir(p.droits().gratuit ? 'parole' : 'coucher');
  }
  return p;
}
const avis = (o) => deciderPro(situation(o), 0, hasardGraine(6), 2000);

test('le coach applique la bonne technique', () => {
  assert.equal(avis({ moi: 'Ah Kd', tableau: 'Qs 7h 2d', styles: ['prudente'], agresseur: 0 }).raison, 'continuation');
  assert.notEqual(avis({ moi: 'Ah Kd', tableau: 'Qs 7h 2d', styles: ['curieuse'], agresseur: 0 }).raison, 'continuation', 'pas de bluff contre qui paie tout');
  assert.equal(avis({ moi: 'Ah Kd', tableau: 'As Kh 7d 2c 9s', styles: ['curieuse'] }).raison, 'valeur-paieur');
  assert.equal(avis({ moi: '9h 8h', tableau: 'Kh 4h 2c', styles: ['solide'] }).raison, 'semi-bluff');
  assert.equal(avis({ moi: '7h 7d', tableau: '7s Kd 2c', styles: ['agressif'], mise: 20 }).raison, 'laisser-bluffer');
  assert.equal(avis({ moi: '7h 3d', tableau: 'As Kd Qc', styles: ['prudente'], mise: 40 }).type, 'coucher');
});

test('position : le bouton parle en dernier', () => {
  const p = situation({ moi: 'Ah Kd', tableau: 'Qs 7h 2d', styles: ['solide', 'solide'], bouton: 0 });
  assert.equal(enPosition(p, 0), true);
  assert.equal(enPosition(p, 1), false);
});

test('chaque raison du coach a une explication et une technique', () => {
  for (const cle of Object.values(TECHNIQUE_DE)) assert.equal(TECHNIQUES[cle].length, 3, cle);
  const p = situation({ moi: 'Ah Kd', tableau: 'Qs 7h 2d', styles: ['prudente'], agresseur: 0 });
  const a = conseiller(p, 0, hasardGraine(1), 200);
  assert.ok(a.pourquoi.length > 40 && a.technique);
});
