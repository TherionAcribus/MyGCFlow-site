// Génère un « My Finds » fictif de trois journées autour du lac d'Annecy, pour
// la capture de la page Parcours (0.0.10). Caches, noms, codes et logs inventés.
// Les logs portent un id (ordre de saisie) et un trouveur fictif, comme un
// vrai My Finds : la reconstruction de l'ordre de passage s'en sert.
import { writeFileSync } from 'node:fs';

const DAYS = [
  ['2025-07-12', [ // Vieille ville d'Annecy, à pied
    [45.8992, 6.1188, 'Gare et canaux', 'Traditional Cache'],
    [45.8985, 6.1236, 'Le Thiou', 'Traditional Cache'],
    [45.8981, 6.1270, 'Palais de l\'Isle', 'Virtual Cache'],
    [45.8966, 6.1262, 'Montée au château', 'Multi-cache'],
    [45.8990, 6.1300, 'Pont des Amours', 'Traditional Cache'],
    [45.9015, 6.1352, 'Jardins de l\'Europe', 'Unknown Cache'],
    [45.9049, 6.1415, 'Impérial', 'Traditional Cache'],
    [45.8935, 6.1340, 'Pâquier sud', 'Earthcache'],
  ]],
  ['2025-07-13', [ // Tour du lac, en voiture
    [45.8640, 6.1420, 'Sévrier, la plage', 'Traditional Cache'],
    [45.8380, 6.1620, 'Saint-Jorioz', 'Traditional Cache'],
    [45.8285, 6.1985, 'Château de Duingt', 'Multi-cache'],
    [45.7770, 6.2190, 'Bout du lac', 'Traditional Cache'],
    [45.8395, 6.2125, 'Talloires', 'Traditional Cache'],
    [45.8590, 6.1985, 'Château de Menthon', 'Unknown Cache'],
    [45.8860, 6.1710, 'Veyrier, le port', 'Traditional Cache'],
  ]],
  ['2025-07-14', [ // Gorges du Fier, puis retour
    [45.8665, 6.0590, 'Gorges du Fier', 'Earthcache'],
    [45.8700, 6.0480, 'Château de Montrottier', 'Traditional Cache'],
    [45.8810, 6.0705, 'Lovagny', 'Traditional Cache'],
    [45.9130, 6.1000, 'Cran-Gevrier', 'Traditional Cache'],
    [45.9210, 6.1440, 'Annecy-le-Vieux', 'Letterbox Hybrid'],
  ]],
];

// Ordre de saisie des logs : celui de la visite, sauf les earthcaches et
// virtuelles, loguées le soir une fois les réponses envoyées.
let code = 0;
const entries = [];
for (const [day, caches] of DAYS) {
  const late = [];
  const early = [];
  for (const c of caches) (/Earthcache|Virtual/.test(c[3]) ? late : early).push(c);
  for (const c of [...early, ...late]) entries.push({ day, c, logId: 70000 + entries.length });
}
const DT = ['1.5/2.0', '2.0/1.5', '1.5/1.5', '2.5/2.0', '3.0/2.5', '1.0/1.5', '2.0/3.0'];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/'/g, '&apos;');
const wpts = entries.map(({ day, c: [lat, lon, name, type], logId }, i) => {
  const gc = 'GCDEMP' + (++code).toString(36).toUpperCase().padStart(2, '0');
  const [d, t] = DT[i % DT.length].split('/');
  const logType = 'Found it';
  return `  <wpt lat="${lat.toFixed(5)}" lon="${lon.toFixed(5)}"><time>2019-0${1 + (i % 9)}-15T00:00:00Z</time><name>${gc}</name><urlname>${esc(name)}</urlname>`
    + `<groundspeak:cache><groundspeak:name>${esc(name)}</groundspeak:name><groundspeak:type>${type}</groundspeak:type>`
    + `<groundspeak:container>${['Micro', 'Small', 'Regular'][i % 3]}</groundspeak:container>`
    + `<groundspeak:difficulty>${d}</groundspeak:difficulty><groundspeak:terrain>${t}</groundspeak:terrain>`
    + `<groundspeak:country>France</groundspeak:country><groundspeak:state>Auvergne-Rhône-Alpes</groundspeak:state>`
    + `<groundspeak:logs><groundspeak:log id="${logId}"><groundspeak:date>${day}T19:00:00Z</groundspeak:date><groundspeak:type>${logType}</groundspeak:type>`
    + `<groundspeak:finder id="31337">demo-mygcflow</groundspeak:finder><groundspeak:text encoded="False">Merci !</groundspeak:text></groundspeak:log></groundspeak:logs>`
    + `</groundspeak:cache></wpt>`;
});

writeFileSync(process.argv[2], `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.0" creator="Groundspeak Pocket Query"
     xmlns="http://www.topografix.com/GPX/1/0"
     xmlns:groundspeak="http://www.groundspeak.com/cache/1/0/1">
  <name>My Finds Pocket Query - démonstration Parcours MyGCFlow</name>
  <desc>Données fictives pour les captures du site</desc>
  <author>Groundspeak</author>
${wpts.join('\n')}
</gpx>
`);
console.log(entries.length, 'caches');
