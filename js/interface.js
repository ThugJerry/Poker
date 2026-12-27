import { ADVERSAIRES } from './adversaires.js';
import { choisirLettres, dessinerCarte } from './cartes-dessin.js';
import { conseiller, LEXIQUE, nb, NOMS_TOURS } from './coach.js';
import { decider } from './decision.js';
import { Fiches } from './fiches.js';
import { installerGuide } from './guide.js';
import { creerJeuCroupier } from './jeu-croupier.js';
import { cinqMeilleures, decrire, pourquoiBat } from './mains.js';
import { Partie } from './partie.js';

const $ = (id) => document.getElementById(id);
const DEPART = 1000;
const DELAIS = { lent: 1700, normal: 950, rapide: 350 };
const CLE = 'tapis-poker';

const memoire = { jeu: 'croupier', ante: 10, aide: true, adversaires: 3, vitesse: 'normal', lettres: 'fr', vue: '3d', jetons: DEPART, vu: false };
try { Object.assign(memoire, JSON.parse(localStorage.getItem(CLE) ?? '{}')); } catch { /* navigation privée : on joue sans mémoire */ }
const retenir = () => { try { localStorage.setItem(CLE, JSON.stringify(memoire)); } catch { /* idem */ } };

let p;                 // partie en cours, à la table à plusieurs
let commencee = false; // une partie est lancée, à l'une ou l'autre table
let session = 0;       // change quand on recommence : arrête l'ancienne boucle
let repondre = null;   // termine l'attente d'un clic du joueur
let avis = null;       // conseil du coach pour la décision en cours
let decisions = [];    // ce que le coach a dit et ce que le joueur a fait
let evenements = [];   // journal de la main
let accelere = false;  // le joueur est couché et veut voir la fin tout de suite
let posees = 0;        // cartes communes déjà affichées
let salle = null;      // vue 3D, chargée seulement si on s'en sert
let fiches = new Fiches();
let etat = 'attente';  // 'attente' | 'decision' | 'fin'

const avecLexique = (t) => t.replace(/ ([:?!%])/g, '\u00a0$1').replace(/\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/g, (_, cle, texte) => `<button type="button" class="mot" data-mot="${cle}">${texte ?? cle}</button>`);
const minuscule = (t) => t[0].toLowerCase() + t.slice(1);
const nom = (i) => p.joueurs[i].nom;

async function pause(ms) {
  await new Promise((r) => setTimeout(r, accelere ? 0 : ms));
  // Le jeu attend pendant qu'on lit les règles ou qu'on change un réglage.
  while (document.querySelector('dialog[open]')) await new Promise((r) => setTimeout(r, 150));
}

const attendreClic = () => new Promise((r) => { repondre = r; });
function envoyer(valeur) { const r = repondre; repondre = null; r?.(valeur); }

const croupier = creerJeuCroupier({ $, memoire, retenir, pause, attendreClic, envoyer, annoncer, vue3d: () => (memoire.vue === '3d' ? salle : null) });
const poserCroupier = croupier.afficher;
croupier.afficher = () => { $('coach').innerHTML = avecLexique(poserCroupier()); $('journal').innerHTML = croupier.journal(); };
const seul = () => memoire.jeu === 'croupier';

/* ---------- Déroulement ---------- */

function nouvellePartie(jetons = DEPART) {
  session++;
  memoire.jetons = jetons;
  retenir();
  commencee = true;
  document.body.classList.toggle('seul', seul());
  if (seul()) { croupier.nouveau(); envoyer(null); lancer(session); return; }
  p = new Partie([
    { nom: 'Toi', jetons },
    ...ADVERSAIRES.slice(0, memoire.adversaires).map((a) => ({ nom: a.nom, jetons: DEPART, style: a.style, conseil: a.conseil, profil: a.profil })),
  ]);
  fiches = new Fiches();
  envoyer(null);
  lancer(session);
}

async function lancer(moi) {
  await ouvrirSalle();
  if (moi !== session) return;
  if (seul()) croupier.boucle(() => moi === session);
  else boucle(moi);
}

// Charge three.js et la salle à la demande. En cas d'échec, le jeu continue avec l'affichage simple.
async function ouvrirSalle() {
  const table = document.querySelector('.table');
  table.classList.toggle('en3d', memoire.vue === '3d');
  if (memoire.vue !== '3d') return;
  const zone = $('salle');
  try {
    if (!salle) {
      const { Salle } = await import('./salle/salle.js');
      salle ??= new Salle(zone);
    }
    if (seul()) { await salle.inviter(); zone.classList.add('pret'); return; }
    if (!p) return;
    await salle.installer(p.joueurs.slice(1).map((j) => j.nom));
    zone.classList.add('pret');
  } catch (e) {
    console.warn('Vue 3D indisponible :', e);
    memoire.vue = 'simple';
    table.classList.remove('en3d');
  }
}

async function boucle(moi) {
  while (moi === session) {
    await jouerMain(moi);
    if (moi !== session) return;
    const suite = await attendreClic();
    if (moi !== session || suite === null) return;
    if (p.joueurs[0].jetons <= 0) { p.joueurs[0].jetons = DEPART; memoire.jetons = DEPART; retenir(); }
  }
}

async function jouerMain(moi) {
  decisions = []; evenements = []; accelere = false; posees = 0; avis = null; etat = 'attente';
  for (const j of p.joueurs) {
    if (j.jetons <= 0) { j.jetons = DEPART; evenements.push(`${j.nom} reprend ${nb(DEPART)} jetons.`); }
  }
  p.demarrer();
  fiches.nouvelleMain(p.joueurs.slice(1).map((j) => j.nom));
  const pose = (i, quoi) => (i === 0 ? `Tu poses la ${quoi} blinde (${p.joueurs[i].mise}).` : `${nom(i)} pose la ${quoi} blinde (${p.joueurs[i].mise}).`);
  evenements.push({ tour: 'preflop' }, pose(p.iPetite, 'petite'), pose(p.iGrosse, 'grosse'));
  annoncer('Nouvelle main. Voici tes deux cartes.');
  afficher();
  await pause(DELAIS[memoire.vitesse]);

  while (!p.finie) {
    if (moi !== session) return;
    if (p.aJouer < 0) {
      const e = p.avancer();
      if (e.type === 'tour') {
        evenements.push({ tour: e.tour });
        annoncer(p.abattage ? `${NOMS_TOURS[e.tour]}. Plus personne ne peut miser : cartes sur table.` : `${NOMS_TOURS[e.tour]}.`);
        afficher();
        await pause(DELAIS[memoire.vitesse] * (p.abattage ? 1.5 : 0.8));
      }
      continue;
    }
    if (p.aJouer === 0) {
      const choix = await demanderJoueur(moi);
      if (moi !== session || !choix) return;
      if (avis) decisions.push({ tour: p.tour, avis, choix });
      avis = null; etat = 'attente';
      raconter(p.agir(choix.type, choix.montant));
      afficher();
      await pause(DELAIS[memoire.vitesse] * 0.4);
      continue;
    }
    afficher();
    await pause(DELAIS[memoire.vitesse]);
    if (moi !== session) return;
    const j = p.joueurs[p.aJouer];
    const a = decider(p, p.aJouer, j.profil);
    raconter(p.agir(a.type, a.montant));
    afficher();
  }
  memoire.jetons = p.joueurs[0].jetons;
  retenir();
  etat = 'fin';
  raconterFin();
  afficher();
}

async function demanderJoueur() {
  etat = 'decision';
  annoncer('À toi de jouer.');
  if (memoire.aide) avis = conseiller(p, 0);
  afficher();
  return attendreClic();
}

/* ---------- Phrases ---------- */

function annoncer(t) { $('annonce').textContent = t; }

function raconter(a) {
  const toi = a.joueur === 0;
  const m = nb(a.montant);
  const t = a.tapis ? ' et fait tapis' : '';
  const formes = {
    coucher: ['Tu te couches.', 'se couche.'],
    parole: ['Tu fais parole.', 'fait parole.'],
    suivre: [`Tu suis (${m}).`, `suit (${m})${t}.`],
    miser: [`Tu mises ${m}.`, `mise ${m}${t}.`],
    relancer: [`Tu relances à ${m}.`, `relance à ${m}${t}.`],
  }[a.type];
  if (!toi) fiches.action(nom(a.joueur), p.tour, a.type);
  if (memoire.vue === '3d') salle?.action(a.joueur, a.type, a.montant, p.pot);
  const phrase = toi ? formes[0] : `${nom(a.joueur)} ${formes[1]}`;
  evenements.push(phrase);
  annoncer(phrase);
}

function raconterFin() {
  const r = p.resultat;
  if (r.abattage) p.joueurs.forEach((j, i) => { if (!j.couche) evenements.push(`${i ? `${j.nom} montre` : 'Tu montres'} : ${minuscule(decrire(r.notes[i]))}.`); });
  r.pots.forEach((pot, k) => {
    const qui = pot.gagnants;
    const lib = r.pots.length > 1 ? (k === 0 ? 'le pot principal' : 'le pot secondaire') : 'le pot';
    const sujet = qui.map((i) => (i ? nom(i) : 'toi')).join(' et ');
    evenements.push(qui.length > 1 ? `Égalité : ${sujet} partagent ${lib} (${nb(pot.montant)}).` : `${qui[0] ? `${sujet} ramasse` : 'Tu ramasses'} ${lib} (${nb(pot.montant)}).`);
  });
  annoncer(bilan().titre);
}

function bilan() {
  const r = p.resultat, moi = p.joueurs[0];
  const net = r.gains[0] - moi.total;
  const g = r.pots.at(-1).gagnants, principal = r.pots[0].gagnants;
  const partage = principal.length > 1;
  let titre;
  if (r.gains[0] > 0 && net > 0) titre = `${partage && principal.includes(0) ? 'Tu partages le pot' : 'Tu gagnes la main'} : +${nb(net)}`;
  else if (r.gains[0] > 0) titre = net === 0 ? 'Pot partagé : tu récupères ta mise' : `Tu récupères une partie du pot : ${nb(net)}`;
  else titre = partage ? `${principal.map(nom).join(' et ')} partagent le pot` : `${nom(principal[0])} gagne le pot : ${nb(r.gains[principal[0]])}`;

  const lignes = [];
  if (!r.abattage) {
    const sansCombat = p.tour === 'preflop' && p.relances === 0;
    lignes.push(sansCombat ? 'Personne n’a voulu jouer : les [[blindes]] suffisent à gagner cette main.' : g[0] === 0
      ? 'Tous les autres se sont couchés. Tu ramasses le pot sans avoir à montrer tes cartes.'
      : `Tous les autres se sont couchés. ${nom(g[0])} n’a pas à montrer ses cartes : on ne saura pas si c’était un [[bluff]].`);
  } else {
    const gagnant = principal.includes(0) ? 0 : principal[0];
    const autres = p.joueurs.map((_, i) => i).filter((i) => r.notes[i] !== null && !principal.includes(i));
    // On compare avec le joueur si possible, sinon avec le meilleur perdant.
    const rival = autres.includes(0) ? 0 : autres.sort((a, b) => r.notes[b] - r.notes[a])[0];
    const avec = (i) => `<strong>${i ? nom(i) : 'Toi'}</strong> : ${minuscule(decrire(r.notes[i]))}`;
    lignes.push(rival === undefined ? `${avec(gagnant)}. Mains identiques : le [[pot]] est partagé.` : `${avec(gagnant)}. ${avec(rival)}. ${pourquoiBat(r.notes[gagnant], r.notes[rival]).replace('kicker', '[[kicker]]')}`);
  }
  return { titre, lignes, net };
}

function verbeConseil(a) {
  if (a.type === 'coucher') return 'te coucher';
  if (a.type === 'parole') return 'faire parole';
  return minuscule(a.verbe);
}
function verbeChoix(c, a) {
  if (c.type === 'coucher') return 'tu t’es couché';
  if (c.type === 'parole') return 'tu as fait parole';
  if (c.type === 'suivre') return `tu as suivi ${nb(a.aPayer)}`;
  return a.aPayer || a.tour === 'preflop' ? `tu as relancé à ${nb(c.montant)}` : `tu as misé ${nb(c.montant)}`;
}

/* ---------- Affichage ---------- */

function parole(j) {
  const d = j.derniere;
  if (!d) return ['', false];
  const m = nb(d.montant);
  const t = {
    petite: `Petite blinde ${m}`, grosse: `Grosse blinde ${m}`, coucher: 'Couché', parole: 'Parole',
    suivre: `Suit ${m}`, miser: `Mise ${m}`, relancer: `Relance à ${m}`,
  }[d.type];
  return [d.tapis ? `Tapis ${m}` : t, d.montant > 0];
}

function afficher() {
  if (seul()) { croupier.afficher(); return; }
  const r = p.finie ? p.resultat : null;
  const gagnants = new Set(r ? r.pots.flatMap((x) => x.gagnants) : []);
  const fortes = new Set();
  if (r?.abattage) for (const i of r.pots[0].gagnants) for (const c of cinqMeilleures([...p.joueurs[i].cartes, ...p.tableau])) fortes.add(c);
  const marque = (c) => (r?.abattage ? (fortes.has(c) ? 'gagne' : 'terne') : '');
  const bouton = '<abbr class="d" title="Bouton : parle en dernier">D</abbr>';

  $('sieges').innerHTML = p.joueurs.slice(1).map((j, k) => {
    const i = k + 1;
    const visible = p.abattage && !j.couche;
    const [texte, mise] = r && gagnants.has(i) ? [`Gagne ${nb(r.gains[i])}`, true] : r?.abattage && !j.couche ? [decrire(r.notes[i]), false] : parole(j);
    return `<div class="siege ${j.couche ? 'couche' : ''} ${p.aJouer === i ? 'actif' : ''}">
      <div class="paire">${j.cartes.map((c) => dessinerCarte(visible ? c : null, visible ? marque(c) : '')).join('')}</div>
      <div class="nom">${j.nom}${p.bouton === i ? bouton : ''}</div>
      <div class="style">${j.style}</div>
      <div class="jetons">${nb(j.jetons)}</div>
      <div class="parle ${mise ? 'mise' : ''}">${texte}</div></div>`;
  }).join('');

  $('pot').textContent = `Pot : ${nb(r ? r.total : p.pot)}`;
  $('tableau').innerHTML = Array.from({ length: 5 }, (_, i) => {
    const c = p.tableau[i];
    return dessinerCarte(c, c === undefined ? '' : `${marque(c)} ${i >= posees ? 'pose' : ''}`);
  }).join('');
  posees = p.tableau.length;

  const moi = p.joueurs[0];
  const [texte, mise] = r && gagnants.has(0) ? [`Gagne ${nb(r.gains[0])}`, true] : r?.abattage && !moi.couche ? [decrire(r.notes[0]), false] : parole(moi);
  $('moi').className = `moi ${moi.couche ? 'couche' : ''}`;
  $('moi').innerHTML = `<div class="paire">${moi.cartes.map((c) => dessinerCarte(c, moi.couche ? '' : marque(c))).join('')}</div>
    <div class="infos"><div class="nom">Toi${p.bouton === 0 ? bouton : ''}</div><div class="jetons">${nb(moi.jetons)} jetons</div>
    <div class="parle ${mise ? 'mise' : ''}">${texte}</div></div>`;

  if (memoire.vue === '3d') salle?.maj(p, r ? bilan().titre : '');
  afficherCommandes();
  afficherCoach();
  $('journal').innerHTML = evenements.map((e) => (e.tour ? `<li class="tour">${NOMS_TOURS[e.tour]}</li>` : `<li>${e}</li>`)).join('');
}

function afficherCommandes() {
  const zone = $('commandes');
  const moi = p.joueurs[0];
  if (etat === 'fin') {
    zone.innerHTML = `<div class="boutons"><button type="button" data-suite>${moi.jetons > 0 ? 'Main suivante' : `Reprendre ${nb(DEPART)} jetons<small>C’est gratuit</small>`}</button></div>`;
    return;
  }
  if (etat !== 'decision') {
    zone.innerHTML = moi.couche && !accelere ? '<div class="boutons"><button type="button" class="discret" data-fin>Passer à la fin de la main</button></div>' : '';
    return;
  }
  const d = p.droits(0);
  const petit = (t) => (memoire.aide ? `<small>${t}</small>` : '');
  const cl = (t) => (avis?.type === t ? 'class="conseille"' : '');
  const boutons = [];
  if (d.gratuit) boutons.push(`<button type="button" data-agir="parole" ${cl('parole')}>Parole${petit('Rester sans payer')}</button>`);
  else {
    boutons.push(`<button type="button" data-agir="coucher" ${cl('coucher')}>Se coucher${petit('Abandonner')}</button>`);
    boutons.push(`<button type="button" data-agir="suivre" ${cl('suivre')}>${d.aPayer === moi.jetons ? 'Tapis' : 'Suivre'} ${nb(d.aPayer)}${petit('Payer pour rester')}</button>`);
  }
  let reglette = '';
  if (d.peutRelancer) {
    const depart = avis?.type === 'relancer' ? avis.montant : d.min;
    boutons.push(`<button type="button" data-agir="relancer" ${cl('relancer')}><span id="texte-relance"></span>${petit(d.gratuit && p.miseMax === 0 ? 'Faire payer les autres' : 'Monter le prix')}</button>`);
    if (d.max > d.min) {
      reglette = `<div class="montant"><div class="rapides">
        <button type="button" data-montant="min">Minimum</button><button type="button" data-montant="0.5">½ pot</button><button type="button" data-montant="1">Pot</button><button type="button" data-montant="max">Tapis</button></div>
        <input type="range" id="montant" min="${d.min}" max="${d.max}" step="1" value="${depart}" aria-label="Montant de la mise"><output id="valeur" for="montant"></output></div>`;
    }
  }
  const rappel = avis ? `<button type="button" class="rappel" data-pourquoi><strong>Conseil : ${verbeConseil(avis)}</strong><span>Pourquoi ?</span></button>` : '';
  zone.innerHTML = `${rappel}${reglette}<div class="boutons">${boutons.join('')}</div>`;
  if (d.peutRelancer) majMontant(avis?.type === 'relancer' ? avis.montant : d.min);
}

let montantChoisi = 0;
function majMontant(v) {
  const d = p.droits(0);
  let m = Math.round(v / 5) * 5;
  if (v >= d.max - 4) m = d.max;
  montantChoisi = Math.max(d.min, Math.min(d.max, m));
  const curseur = $('montant');
  if (curseur) { curseur.value = montantChoisi; $('valeur').textContent = nb(montantChoisi); }
  $('texte-relance').textContent = montantChoisi === d.max ? `Tapis ${nb(d.max)}` : `${p.miseMax === 0 ? 'Miser' : 'Relancer à'} ${nb(montantChoisi)}`;
}

function blocEnFace() {
  const attaque = (j) => j.lecture.part <= 0.28 || j.lecture.force > 0;
  const enFace = p.joueurs.filter((j, i) => i && !j.couche && (attaque(j) || (p.tour !== 'preflop' && fiches.resume(j.nom))));
  if (!enFace.length) return '';
  return `<section><h3>En face</h3><ul>${enFace.map((j) => `<li><strong>${j.nom}</strong>${attaque(j) ? ' a misé dans cette main.' : ''} Style ${j.style} : ${j.conseil} ${fiches.resume(j.nom) ?? ''}</li>`).join('')}</ul></section>`;
}

function balance(a) {
  const x = Math.round(a.eq * 100), y = Math.round(a.prix * 100);
  const contre = a.nb > 1 ? `contre ${a.nb} adversaires` : 'contre 1 adversaire';
  const seuil = a.aPayer ? `<div class="seuil" style="left:${y}%"></div><span class="bas" style="${y > 50 ? `right:${100 - y}%` : `left:${y}%`}">Prix : il faut ${y} %</span>` : '';
  return `<section><h3>Tes chances et le [[prix]]</h3><p>Tu gagnes ${a.frequence} ${contre}.${a.aPayer ? '' : ' Tu n’as rien à payer pour l’instant.'}</p>
    <div class="balance" role="img" aria-label="Chances ${x} %${a.aPayer ? `, prix ${y} %` : ''}"${a.aPayer ? '' : ' style="margin-bottom:0"'}><div class="part" style="width:${x}%"></div><span class="haut">Tes chances : ${x} %</span>${seuil}</div>${a.type === 'coucher' && x > y ? '<p>Tes chances dépassent le prix, mais elles comptent comme si la main s’arrêtait là. D’autres mises vont suivre, et une main faible devra souvent abandonner après avoir payé.</p>' : ''}</section>`;
}

function afficherCoach() {
  if (seul()) { croupier.afficher(); return; }
  const zone = $('coach');
  let h;
  if (etat === 'fin') {
    const b = bilan();
    h = `<h2>${b.titre}</h2>${b.lignes.map((l) => `<p>${l}</p>`).join('')}${memoire.aide ? retourSurDecisions(b) : ''}`;
  } else if (!memoire.aide) {
    h = '<h2>Aide désactivée</h2><p>Active « Aide » en haut pour voir quoi faire, et pourquoi, à chaque tour.</p>';
  } else if (avis) {
    const a = avis;
    h = `<div><h2>${NOMS_TOURS[a.tour]}</h2><p class="ou">${a.ou}</p></div>
      <section class="conseil"><h2>Conseil : ${verbeConseil(a)}</h2><p>${a.pourquoi}</p>${a.serre ? '<p class="serre">C’est serré : l’autre choix se défend aussi.</p>' : ''}</section>
      ${a.technique ? `<section class="technique"><h3>Technique de pro : ${minuscule(a.technique[0])}</h3><p>${a.technique[1]}</p><p class="repere">${a.technique[2]}</p></section>` : ''}
      <section><h3>Ta main : ${minuscule(a.main).replace(/^(as|roi|dame|valet)\b/, (m) => m[0].toUpperCase() + m.slice(1))}</h3><p>${a.noteMain}</p></section>
      ${a.tirage ? `<section><h3>Ce qui peut arriver</h3><p>${a.tirage}</p></section>` : ''}
      ${balance(a)}
      ${a.dangers.length ? `<section><h3>À surveiller</h3><ul>${a.dangers.map((x) => `<li>${x}</li>`).join('')}</ul></section>` : ''}
      ${blocEnFace()}
      ${a.autres.length ? `<section><h3>Et les autres choix ?</h3><ul>${a.autres.map(([t, x]) => `<li><strong>${t}</strong> : ${x}</li>`).join('')}</ul></section>` : ''}`;
  } else {
    const moi = p.joueurs[0];
    const der = decisions.at(-1);
    const retour = der && (suivi(der) ? 'Tu as suivi le conseil.' : `Le conseil était de ${verbeConseil(der.avis)}, ${verbeChoix(der.choix, der.avis)}. On verra à la fin.`);
    h = `<div><h2>${NOMS_TOURS[p.tour]}</h2><p class="ou">${moi.couche ? 'Tu es couché : tu ne peux plus rien perdre dans cette main. Observe ce que font les autres.' : p.abattage ? 'Plus personne ne peut miser. Les cartes restantes arrivent et décident.' : 'Les autres jouent. Ton tour arrive.'}</p></div>${retour ? `<p>${retour}</p>` : ''}${blocEnFace()}`;
  }
  zone.innerHTML = avecLexique(h);
}

const suivi = (d) => d.avis.type === d.choix.type;

function retourSurDecisions(b) {
  if (!decisions.length) return '';
  const ecarts = decisions.filter((d) => !suivi(d));
  const der = decisions.at(-1);
  let h = '<section><h3>Tes décisions</h3>';
  h += ecarts.length
    ? `<ul>${ecarts.map((d) => `<li><strong>${NOMS_TOURS[d.tour]}</strong> : le conseil était de ${verbeConseil(d.avis)}, ${verbeChoix(d.choix, d.avis)}.</li>`).join('')}</ul>`
    : `<p>Tu as suivi ${decisions.length > 1 ? 'tous les conseils' : 'le conseil'}.</p>`;
  h += '</section>';
  const paye = der.choix.type === 'suivre' || der.choix.type === 'relancer';
  if (p.resultat.abattage && !p.joueurs[0].couche) {
    if (b.net < 0 && der.avis.eq >= 0.55) h += `<p>À ta dernière décision, tu avais ${Math.round(der.avis.eq * 100)} % de chances. Tu as perdu cette fois, mais jouer comme ça rapporte sur la durée.</p>`;
    if (b.net > 0 && paye && der.avis.eq < der.avis.prix) h += '<p>Tu as gagné, mais avec de la chance : à ce prix-là, tu perdrais des jetons sur la durée.</p>';
  }
  if (b.net <= -300) h += '<p><strong>Attention au tilt.</strong> Après une grosse perte, on a envie de se refaire tout de suite et on joue trop de mains. Reviens aux bonnes mains de départ.</p>';
  if (p.joueurs[0].couche && suivi(der) && der.tour !== 'preflop') h += '<p>Se coucher au bon moment est une bonne décision, même si ta main aurait pu gagner.</p>';
  return h;
}

/* ---------- Clics ---------- */

$('commandes').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if ('pourquoi' in d) { $('coach').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return; }
  if (seul()) { if (croupier.clic(d)) croupier.afficher(); return; }
  if (d.agir) envoyer({ type: d.agir, montant: d.agir === 'relancer' ? montantChoisi : 0 });
  else if (d.montant) {
    const x = p.droits(0);
    if (d.montant === 'min') majMontant(x.min);
    else if (d.montant === 'max') majMontant(x.max);
    else majMontant(p.miseMax + Number(d.montant) * (x.pot + x.aPayer));
  } else if ('suite' in d) { window.scrollTo({ top: 0 }); envoyer(true); }
  else if ('fin' in d) { accelere = true; afficherCommandes(); }
});
$('commandes').addEventListener('input', (e) => { if (e.target.id === 'montant') majMontant(Number(e.target.value)); });

$('carnet').addEventListener('click', (e) => {
  const jeu = e.target.closest('[data-jeu]')?.dataset.jeu;
  if (jeu) { changerJeu(jeu); return; }
  const mot = e.target.closest('[data-mot]')?.dataset.mot;
  if (!mot) return;
  const [titre, texte] = LEXIQUE[mot];
  $('definition').innerHTML = `<strong>${titre}</strong>${texte}`;
  $('definition').showPopover();
});

$('aide').checked = memoire.aide;
function reglerAide(oui) {
  memoire.aide = oui;
  $('aide').checked = oui;
  retenir();
  if (seul()) { croupier.aide(oui); if (commencee) croupier.afficher(); return; }
  avis = oui && etat === 'decision' ? conseiller(p, 0) : null;
  if (p) { afficherCommandes(); afficherCoach(); }
}
$('aide').addEventListener('change', (e) => reglerAide(e.target.checked));

// Changer de table garde les jetons : la main en cours s'arrête là.
function changerJeu(jeu) {
  if (jeu === memoire.jeu && commencee) return;
  memoire.jeu = jeu;
  $('salle').classList.remove('pret');
  nouvellePartie(memoire.jetons >= 15 ? memoire.jetons : DEPART);
}

const ouvrirGuide = installerGuide(() => { if (!commencee) nouvellePartie(memoire.jetons || DEPART); });
document.querySelector('.barre nav').addEventListener('click', (e) => {
  const c = e.target.closest('[data-ouvre]')?.dataset.ouvre;
  if (c) ouvrirGuide(c === 'but' && seul() ? 'croupier' : c);
});

$('ouvrir-reglages').addEventListener('click', () => {
  for (const n of ['jeu', 'adversaires', 'vitesse', 'lettres', 'vue']) document.querySelector(`[name=${n}][value="${memoire[n]}"]`).checked = true;
  $('reglages').showModal();
});
$('reglages').addEventListener('change', (e) => {
  const { name, value } = e.target;
  if (name === 'jeu') { changerJeu(value); return; }
  memoire[name] = name === 'adversaires' ? Number(value) : value;
  retenir();
  if (name === 'lettres') { choisirLettres(value); salle?.changerLettres(); afficher(); }
  if (name === 'vue') ouvrirSalle().then(afficher);
  if (name === 'adversaires') { if (seul()) memoire.jeu = 'table'; nouvellePartie(); document.querySelector('[name=jeu][value=table]').checked = true; }
});
$('recommencer').addEventListener('click', () => { $('reglages').close(); nouvellePartie(); });

$('accueil').addEventListener('click', (e) => {
  const c = e.target.closest('[data-debut]')?.dataset.debut;
  if (!c) return;
  if (c === 'table' || c === 'croupier') memoire.jeu = c;
  $('accueil').close();
  if (c === 'regles') ouvrirGuide('croupier');
});
$('accueil').addEventListener('close', () => {
  memoire.vu = true;
  retenir();
  // Le guide s'ouvre juste après la fermeture si on l'a choisi ; il lancera la partie en se fermant.
  setTimeout(() => { if (!commencee && !$('guide').open) nouvellePartie(memoire.jetons || DEPART); });
});

choisirLettres(memoire.lettres);
ouvrirSalle();
if (memoire.vu) nouvellePartie(memoire.jetons || DEPART);
else $('accueil').showModal();

if (location.hash === '#essai') window.essai = { get p() { return p; }, get salle() { return salle; }, croupier };
