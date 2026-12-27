// Combien garde la maison contre un joueur parfait, et quelles mains il suit. Usage : node outils/avantage-maison.js [donnes] [graine]
import { analyser } from '../js/croupier.js';
import { hasardGraine, melanger, paquet, rang } from '../js/cartes.js';
import { tirages } from '../js/decision.js';
import { categorie, evaluer, rangNote } from '../js/mains.js';

const N = Number(process.argv[2] ?? 2000), g = hasardGraine(Number(process.argv[3] ?? 1));
let s = 0, c = 0, suivies = 0;
const cas = {};
for (let k = 0; k < N; k++) {
  const m = melanger(paquet(), g), moi = [m[0], m[1]], flop = [m[2], m[3], m[4]];
  const a = analyser(moi, flop), x = Math.max(-1, a.moyenne);
  s += x; c += x * x; if (a.suivre) suivies++;
  const note = evaluer([...moi, ...flop]), t = tirages(moi, flop);
  const h = Math.max(...moi.map(rang)), b = Math.min(...moi.map(rang));
  const paire = categorie(note) === 1 && moi.map(rang).includes(rangNote(note, 0));
  const cle = categorie(note) > 1 ? 'deux paires ou mieux' : paire ? 'paire avec une de mes cartes' : t.total >= 8 ? 'tirage à 8 cartes ou plus'
    : `${categorie(note) === 1 ? 'paire au milieu' : 'rien'}, ${h === 12 ? 'As' : h === 11 ? 'Roi' : h === 10 ? 'Dame' : h === 9 ? 'Valet' : '10 ou moins'}${b >= 7 && h < 12 ? ' et une carte à partir du 9' : ''}${t.total >= 4 ? ', petit tirage' : ''}`;
  (cas[cle] ??= [0, 0]); cas[cle][0]++; if (a.suivre) cas[cle][1]++;
}
const m = s / N;
if (process.argv[4] === 'json') console.log(JSON.stringify({ s, c, suivies, N, cas }));
else {
  console.log(`Joueur parfait : ${(m * 100).toFixed(2)} % de l'ante par main (± ${(196 * Math.sqrt((c / N - m * m) / N)).toFixed(2)}), ${(suivies / N * 100).toFixed(1)} % des mains suivies`);
  for (const [k, [n, o]] of Object.entries(cas).sort((x, y) => y[1][0] - x[1][0])) console.log(`${k} : ${(n / N * 100).toFixed(1)} % des mains, suivre ${(o / n * 100).toFixed(0)} %`);
}
