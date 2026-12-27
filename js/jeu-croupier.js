import { rang } from './cartes.js';
import { dessinerCarte } from './cartes-dessin.js';
import { nb, nomDepart, phraseTirages } from './coach.js';
import { analyser, BAREME, Donne } from './croupier.js';
import { tirages } from './decision.js';
import { categorie, cinqMeilleures, decrire, evaluer, pourquoiBat, rangNote } from './mains.js';

const JETONS = [5, 10, 25, 50, 100];
const DEPART = 1000, MINI = 5, MAXI = 500;
const minuscule = (t) => t[0].toLowerCase() + t.slice(1);
const signe = (x) => (x > 0 ? `+${nb(x)}` : x < 0 ? `−${nb(-x)}` : '0');
const pc = (x) => `${Math.round(x * 100)} %`;
const jetons = (x) => { const a = Math.abs(x), t = a >= 10 ? nb(Math.round(a)) : (Math.round(a * 10) / 10).toLocaleString('fr-FR'); return `${t} jeton${a >= 2 ? 's' : ''}`; };

/* ---------- Le conseil ---------- */

export function conseillerCroupier(donne) {
  const flop = donne.tableau.slice(0, 3), { moi, ante } = donne;
  const a = analyser(moi, flop), moyenne = a.moyenne * ante;
  const note = evaluer([...moi, ...flop]), t = tirages(moi, flop);
  const pourquoi = !a.suivre
    ? `Suivre te ferait perdre ${jetons(moyenne)} en moyenne. Abandonner n’en coûte que ${nb(ante)}.`
    : moyenne >= 0 ? `En suivant, une main comme celle-ci te rapporte ${jetons(moyenne)} en moyenne.`
      : `Une main comme celle-ci perd ${jetons(moyenne)} en moyenne. Mais abandonner en coûte ${nb(ante)} à coup sûr : suivre perd moins.`;
  return {
    type: a.suivre ? 'suivre' : 'coucher', a, moyenne, pourquoi, serre: Math.abs(a.moyenne + 1) < 0.1,
    main: categorie(note) ? decrire(note) : nomDepart(moi), note: noteMain(moi, flop, note),
    tirage: phraseTirages(t, 'flop'), repere: repere(moi, note, t, a.suivre),
  };
}

function noteMain(moi, flop, note) {
  const c = categorie(note), r = moi.map(rang), sur = flop.map(rang);
  const auMilieu = sur.some((x, i) => sur.indexOf(x) !== i);
  if (c === 0) return Math.max(...r) >= 11 ? 'Pas encore de combinaison, mais une carte très haute : elle bat le croupier quand il n’a rien non plus.' : 'Aucune combinaison pour l’instant, seulement des cartes à côté.';
  if (c === 1) return r.includes(rangNote(note, 0)) ? 'Cette paire est à toi : le croupier ne l’a pas.' : 'Cette paire est au milieu : le croupier l’a aussi. Seules tes cartes à côté comptent.';
  if (c === 2) return auMilieu ? 'Une des deux paires est au milieu : le croupier l’a aussi.' : 'Deux paires faites avec tes deux cartes : une main forte.';
  if (c === 3) return new Set(sur).size === 1 ? 'Le [[brelan]] est au milieu : le croupier l’a aussi.' : 'Un [[brelan]] : une main très forte.';
  return 'Une main très forte, déjà complète après cinq cartes.';
}

// Le repère à retenir, selon le type de main.
// Chiffres mesurés avec outils/avantage-maison.js sur 35 000 donnes.
function repere(moi, note, t, suivre) {
  const h = Math.max(...moi.map(rang));
  if (categorie(note) > 1 || moi.map(rang).includes(rangNote(note, 0)) && categorie(note) === 1) return ['Une paire à toi, tu suis', 'Dès qu’une de tes cartes fait une paire, suivre est meilleur que d’abandonner, même avec une petite paire.'];
  if (t.total >= 8) return ['Un vrai tirage, tu suis', 'S’il te manque une seule carte pour une couleur ou une suite, tu as encore deux cartes à voir pour le même prix.'];
  if (h >= 9) return suivre
    ? ['Un Valet ou mieux, tu suis', 'Même sans combinaison, avec un As, un Roi, une Dame ou un Valet, suivre est le bon choix environ 19 fois sur 20.']
    : ['L’exception au Valet', 'D’habitude, on suit avec un Valet ou mieux. Mais ici, les trois cartes du milieu aident trop le croupier.'];
  return suivre
    ? ['Rien au-dessus du 10, mais jouable', 'Dans ce cas, on abandonne environ 2 fois sur 3. Cette main fait partie du tiers à garder : suivre perd un peu moins que l’ante.']
    : ['Rien au-dessus du 10, tu abandonnes', 'Pas de paire à toi, pas de vrai tirage, et tes deux cartes à 10 ou moins : 9 abandons sur 10 se trouvent là.'];
}

/* ---------- Le jeu ---------- */

// outils : ce que l'interface prête au jeu (page, réglages, attentes, vue 3D).
export function creerJeuCroupier({ $, memoire, retenir, pause, attendreClic, envoyer, annoncer, vue3d }) {
  let phase = 'mise', donne = null, n = 0, posee = true, conseil = null, choixFait = null, dire = '', journal = [], accelere = false;
  let bilanSeance = { mains: 0, net: 0 };
  const lent = () => ({ lent: 1.5, normal: 1, rapide: 0.6 })[memoire.vitesse];
  const plafond = () => Math.min(MAXI, Math.floor(memoire.jetons / 15) * 5); // il faut pouvoir suivre ensuite
  const caler = () => { memoire.ante = Math.max(0, Math.min(plafond(), memoire.ante)); retenir(); };

  function nouveau() {
    phase = 'mise'; donne = null; conseil = null; choixFait = null; posee = true; journal = []; bilanSeance = { mains: 0, net: 0 };
    if (!memoire.ante) memoire.ante = 10;
    caler();
    dire = 'Faites vos jeux.';
  }

  async function boucle(vivant) {
    afficher();
    vue3d()?.jeu?.geste('inviter');
    while (vivant()) {
      const c = await attendreClic();
      if (!vivant() || !c) return;
      if (c === 'recharger') { memoire.jetons = DEPART; memoire.ante = 10; retenir(); phase = 'mise'; donne = null; n++; posee = true; dire = 'Faites vos jeux.'; afficher(); continue; }
      if (c === 'distribuer') await jouer(vivant);
    }
  }

  async function jouer(vivant) {
    caler();
    const ante = memoire.ante;
    if (!ante) return;
    memoire.jetons -= ante; retenir();
    donne = new Donne(ante); n++;
    conseil = memoire.aide ? conseillerCroupier(donne) : null;
    choixFait = null; posee = true; phase = 'donne'; dire = 'Rien ne va plus.';
    journal = [`Tu mises ${nb(ante)} d’ante.`, 'Camille distribue deux cartes à chacun, puis le flop.'];
    annoncer('Tes deux cartes, puis trois au milieu.');
    afficher();
    await pause(vue3d() ? 1900 : 700 * lent());
    if (!vivant()) return;

    phase = 'choix'; dire = 'Vous suivez ?';
    annoncer(`À toi : abandonner tes ${nb(ante)}, ou suivre pour ${nb(ante * 2)} de plus.`);
    afficher();
    choixFait = await attendreClic();
    if (!vivant() || !choixFait) return;
    if (!conseil) conseil = conseillerCroupier(donne);
    donne.choisir(choixFait === 'suivre');
    memoire.jetons -= donne.suivi; retenir();
    journal.push(donne.suivi ? `Tu suis pour ${nb(donne.suivi)}.` : 'Tu abandonnes ton ante.');
    phase = 'suite'; dire = donne.suivi ? 'Vous suivez.' : 'Vous abandonnez.';
    annoncer(donne.suivi ? 'Les deux dernières cartes arrivent.' : 'Camille montre quand même la fin, pour voir.');
    afficher();
    await pause(700 * lent());
    for (const nom of ['Quatrième carte.', 'Dernière carte.']) {
      if (!vivant()) return;
      donne.carteSuivante(); dire = nom; afficher();
      await pause(950 * lent());
    }
    if (!vivant()) return;
    const r = donne.finir();
    memoire.jetons += r.rendu; retenir();
    bilanSeance.mains++; bilanSeance.net += r.net;
    phase = 'fin'; posee = false;
    dire = { couche: 'À la suivante.', passe: 'Pas de jeu.', gagne: 'Bien joué !', egalite: 'Égalité.', perd: 'La maison gagne.' }[r.issue];
    journal.push(`Camille montre : ${minuscule(decrire(r.lui))}${r.joue ? '' : ', moins qu’une paire de 4 : elle ne joue pas'}.`, titre() + '.');
    caler();
    annoncer(titre());
    afficher();
  }

  /* ---------- Textes ---------- */

  function titre() {
    const { issue, net } = donne.resultat;
    return { couche: `Tu abandonnes : ${signe(net)}`, passe: `Le croupier ne joue pas : ${signe(net)}`, gagne: `Tu gagnes : ${signe(net)}`, egalite: 'Égalité : tu récupères tes mises', perd: `Le croupier gagne : ${signe(net)}` }[issue];
  }

  const tableBareme = (ligne = -1) => `<table class="bareme"><caption>Ce que paie l’ante quand tu gagnes</caption>${BAREME.map(([nom, x], k) => `<tr${k === ligne ? ' class="paye"' : ''}><td>${nom}</td><td>${x} pour 1</td></tr>`).join('')}</table>`;

  function chancesHtml(a) {
    const g = a.gagne + a.passe;
    return `<section><h3>Tes chances si tu suis</h3><p>Tu gagnes ${pc(a.gagne)} du temps. En plus, ${pc(a.passe)} du temps, le croupier ne joue pas et ton ante est payée.</p>
      <div class="balance" style="margin-bottom:0" role="img" aria-label="Tu gagnes ${pc(g)}"><div class="part" style="width:${g * 100}%"></div><span class="haut">Au total : ${pc(g)}</span></div></section>`;
  }

  function coach() {
    if (phase === 'fin') return finHtml();
    if (phase === 'mise') {
      return `<div><h2>À toi de miser</h2><p class="ou">Tu joues seul contre le croupier. Touche les jetons pour changer ta mise, puis « Distribuer ».</p></div>
        <section><h3>Une main en trois temps</h3><ol class="temps"><li>Tu poses ta mise de départ : l’[[ante]].</li><li>Tu reçois deux cartes, et trois arrivent au milieu. Tu abandonnes ton ante, ou tu suis en payant deux fois l’ante.</li><li>Les deux dernières cartes tombent. La meilleure main de cinq cartes gagne.</li></ol></section>
        ${memoire.aide ? `<section class="technique"><h3>Technique de pro : une petite part à la fois</h3><p>Mise environ 1 jeton sur 100 de ce que tu as. Une main peut te coûter trois fois l’ante, et il arrive d’en perdre plusieurs de suite.</p><p class="repere">Avec ${nb(memoire.jetons)} jetons : une ante de ${nb(Math.max(MINI, Math.round(memoire.jetons / 500) * 5))}.</p></section>` : ''}
        ${tableBareme()}
        <p><button type="button" class="mot" data-jeu="table">Jouer plutôt à plusieurs</button></p>`;
    }
    if (!memoire.aide) return '<h2>Aide désactivée</h2><p>Active « Aide » en haut pour voir quoi faire, et pourquoi.</p>';
    if (phase === 'choix' && conseil) {
      const c = conseil, { ante } = donne;
      const plus = Math.max(ante, Math.abs(c.moyenne)), barre = (nom, v, oui) => `<div class="duel ${oui ? 'mieux' : ''}"><span>${nom}</span><i style="width:${Math.max(2, Math.abs(v) / plus * 100)}%" class="${v < 0 ? 'moins' : 'plus'}"></i><b>${v > -0.05 && v < 0.05 ? '0' : (v > 0 ? '+' : '−') + jetons(v).split(' ')[0]}</b></div>`;
      return `<div><h2>Suivre ou abandonner</h2><p class="ou">C’est ta seule décision de la main.</p></div>
        <section class="conseil"><h2>Conseil : ${c.type === 'suivre' ? `suivre pour ${nb(ante * 2)}` : 'abandonner'}</h2><p>${c.pourquoi}</p>${c.serre ? '<p class="serre">C’est serré : l’autre choix se défend aussi.</p>' : ''}</section>
        <section><h3>Ce que chaque choix donne en moyenne</h3><div class="duels">${barre('Suivre', c.moyenne, c.type === 'suivre')}${barre('Abandonner', -ante, c.type === 'coucher')}</div></section>
        <section class="technique"><h3>Technique de pro : ${minuscule(c.repere[0])}</h3><p>${c.repere[1]}</p><p class="repere">Un joueur parfait suit environ 8 mains sur 10.</p></section>
        <section><h3>Ta main : ${/^(As|Roi|Dame|Valet)\b/.test(c.main) ? c.main : minuscule(c.main)}</h3><p>${c.note}</p></section>
        ${c.tirage ? `<section><h3>Ce qui peut arriver</h3><p>${c.tirage}</p></section>` : ''}
        ${chancesHtml(c.a)}`;
    }
    const texte = phase === 'donne' ? 'Camille distribue. Tu auras un seul choix à faire.' : donne.couche ? 'Tu ne risques plus rien. Regarde ce qui serait arrivé.' : 'Les mises sont faites. Les cartes décident.';
    const suivi = phase === 'suite' && conseil ? `<p>${conseil.type === choixFait ? 'Tu as suivi le conseil.' : `Le conseil était de ${conseil.type === 'suivre' ? 'suivre' : 'laisser tomber'}. On verra à la fin.`}</p>` : '';
    return `<div><h2>${phase === 'donne' ? 'Les cartes arrivent' : 'La fin de la main'}</h2><p class="ou">${texte}</p></div>${suivi}`;
  }

  function finHtml() {
    const r = donne.resultat, { ante, suivi } = donne;
    const moi = `<strong>Toi</strong> : ${minuscule(decrire(r.moi))}`, lui = `<strong>Camille</strong> : ${minuscule(decrire(r.lui))}`;
    let h = `<h2>${titre()}</h2>`;
    if (r.issue === 'passe') h += `<p>${lui}. C’est moins qu’une paire de 4, donc le croupier ne joue pas. Ton ante est payée et ta mise pour suivre t’est rendue.</p>`;
    else if (r.issue === 'egalite') h += `<p>${moi}. ${lui}. Mains identiques : personne ne gagne.</p>`;
    else if (r.issue === 'couche') h += `<p>${moi}. ${lui}. ${!r.joue ? 'Avec moins qu’une paire de 4, le croupier n’aurait pas joué.' : r.moi === r.lui ? 'Mains identiques.' : r.moi > r.lui ? pourquoiBat(r.moi, r.lui) : pourquoiBat(r.lui, r.moi)}</p>`;
    else h += `<p>${r.issue === 'gagne' ? `${moi}. ${lui}. ${pourquoiBat(r.moi, r.lui)}` : `${lui}. ${moi}. ${pourquoiBat(r.lui, r.moi)}`}</p>`;
    if (r.net > 0) h += `<section><h3>Tes gains</h3><ul><li>Ante de ${nb(ante)} : ${signe(ante * BAREME[r.ligne][1])}</li><li>Suivre, ${nb(suivi)} : ${r.issue === 'gagne' ? `+${nb(suivi)}` : 'rendu'}</li></ul></section>`;
    if (memoire.aide && conseil) {
      const suiviConseil = conseil.type === choixFait;
      let t;
      if (choixFait === 'coucher') {
        const aurait = r.enSuivant > 0 ? `En suivant, tu aurais gagné ${nb(r.enSuivant)}` : r.enSuivant < 0 ? `En suivant, tu aurais perdu ${nb(-r.enSuivant)}` : 'En suivant, tu aurais récupéré tes mises';
        t = suiviConseil ? `Tu as suivi le conseil. ${aurait}. ${r.enSuivant > 0 ? 'Ça arrive, mais sur beaucoup de mains comme celle-ci, abandonner coûte moins cher.' : ''}` : `Le conseil était de suivre. ${aurait}. Abandonner trop souvent est l’erreur la plus fréquente à ce jeu.`;
      } else if (suiviConseil) t = r.net < 0 ? 'Tu as suivi le conseil. Perdre cette fois ne veut pas dire que c’était une erreur : la même décision est la bonne à la longue.' : 'Tu as suivi le conseil.';
      else t = `Le conseil était d’abandonner. ${r.net > 0 ? 'Tu as eu de la chance : à la longue, suivre avec cette main coûte plus cher.' : 'Avec cette main, suivre coûte trop cher à la longue.'}`;
      h += `<section><h3>Ta décision</h3><p>${t}</p></section>`;
    }
    h += tableBareme(r.net > 0 ? r.ligne : -1);
    const s = bilanSeance;
    h += `<section><h3>Depuis le début</h3><p>${s.mains} main${s.mains > 1 ? 's' : ''}, ${s.net === 0 ? 'à l’équilibre' : `${signe(s.net)} jetons`}. À la longue, la maison garde un petit avantage, même contre un joueur parfait.</p></section>`;
    return h;
  }

  /* ---------- Affichage ---------- */

  function dessiner() {
    const r = phase === 'fin' ? donne.resultat : null;
    const fortes = new Set();
    const montre = r?.joue; // si le croupier ne joue pas, aucune main ne l'emporte
    if (montre) for (const c of cinqMeilleures([...(r.moi >= r.lui ? donne.moi : donne.lui), ...donne.toutes])) fortes.add(c);
    const marque = (c) => (montre ? (fortes.has(c) ? 'gagne' : 'terne') : '');
    const mise = phase === 'mise' || (phase === 'fin' && posee) ? memoire.ante : phase === 'fin' ? 0 : donne.ante;
    const reste = memoire.jetons - (phase === 'mise' || phase === 'fin' ? mise : 0);
    const motLui = r ? decrire(r.lui) : '', motMoi = r ? decrire(r.moi) : phase === 'choix' && categorie(evaluer([...donne.moi, ...donne.tableau])) ? decrire(evaluer([...donne.moi, ...donne.tableau])) : '';

    const cachees = donne ? donne.lui.map((c) => dessinerCarte(donne.ouvert ? c : null, donne.ouvert ? marque(c) : '')).join('') : '';
    $('sieges').innerHTML = `<div class="siege"><div class="paire">${cachees}</div><div class="nom">Camille</div><div class="style">croupière</div><div class="parle ${r ? '' : 'mise'}">${motLui || dire}</div></div>`;
    $('pot').textContent = mise ? `Ante : ${nb(mise)}${donne?.suivi && phase !== 'fin' ? `, suivre : ${nb(donne.suivi)}` : ''}` : '';
    $('tableau').innerHTML = Array.from({ length: 5 }, (_, i) => { const c = donne?.tableau[i]; return dessinerCarte(c, c === undefined ? '' : marque(c)); }).join('');
    $('moi').className = `moi ${donne?.couche ? 'couche' : ''}`;
    $('moi').innerHTML = `<div class="paire">${donne ? donne.moi.map((c) => dessinerCarte(c, marque(c))).join('') : ''}</div><div class="infos"><div class="nom">Toi</div><div class="jetons">${nb(reste)} jetons</div><div class="parle">${motMoi}</div></div>`;
    vue3d()?.jeu?.maj({ n, phase, donne, mise, reste, total: memoire.jetons, dire, titre: r ? titre() : '', motMoi, motLui, fortes: montre ? fortes : null });
    commandes();
    return coach();
  }

  function commandes() {
    const zone = $('commandes');
    const petit = (t) => (memoire.aide ? `<small>${t}</small>` : '');
    if (phase === 'mise' || phase === 'fin') {
      if (plafond() < MINI) { zone.innerHTML = `<div class="boutons"><button type="button" data-recharger>Reprendre ${nb(DEPART)} jetons<small>C’est gratuit</small></button></div>`; return; }
      const { ante } = memoire;
      zone.innerHTML = `<div class="miser"><div class="pile" role="group" aria-label="Ajouter à la mise">${JETONS.map((v) => `<button type="button" class="jeton v${v}" data-jeton="${v}" ${ante + v > plafond() ? 'disabled' : ''} aria-label="Ajouter ${v}">${v}</button>`).join('')}</div><button type="button" class="effacer" data-effacer ${ante ? '' : 'disabled'}>Effacer</button></div>
        <div class="boutons"><button type="button" data-distribuer class="conseille" ${ante ? '' : 'disabled'}>${ante ? `${phase === 'fin' ? 'Rejouer' : 'Distribuer'}, ante de ${nb(ante)}` : 'Touche un jeton pour miser'}</button></div>`;
      return;
    }
    if (phase !== 'choix') { zone.innerHTML = ''; return; }
    const cl = (t) => (memoire.aide && conseil?.type === t ? 'class="conseille"' : '');
    const rappel = memoire.aide && conseil ? `<button type="button" class="rappel" data-pourquoi><strong>Conseil : ${conseil.type === 'suivre' ? 'suivre' : 'abandonner'}</strong><span>Pourquoi ?</span></button>` : '';
    zone.innerHTML = `${rappel}<div class="boutons"><button type="button" data-choix="coucher" ${cl('coucher')}>Abandonner${petit(`Tu perds ton ante de ${nb(donne.ante)}`)}</button><button type="button" data-choix="suivre" ${cl('suivre')}>Suivre ${nb(donne.ante * 2)}${petit('Deux fois l’ante')}</button></div>`;
  }

  const jeu = {
    nouveau, boucle, afficher: dessiner,
    journal: () => journal.map((e) => `<li>${e}</li>`).join(''),
    aide(oui) { if (oui && phase === 'choix' && !conseil) conseil = conseillerCroupier(donne); },
    // Renvoie vrai si l'affichage doit être refait.
    clic(d) {
      if (d.jeton) { memoire.ante = Math.min(plafond(), memoire.ante + Number(d.jeton)); posee = true; retenir(); return true; }
      if ('effacer' in d) { memoire.ante = 0; posee = true; retenir(); return true; }
      if ('distribuer' in d) { window.scrollTo({ top: 0 }); envoyer('distribuer'); }
      if ('recharger' in d) envoyer('recharger');
      if (d.choix) envoyer(d.choix);
      return false;
    },
  };
  const afficher = () => jeu.afficher();
  return jeu;
}
