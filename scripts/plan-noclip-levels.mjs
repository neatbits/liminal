// Planlegger temaene (og variantene) i de hundre nivåene i Noclip og skriver gen/noclip-plan.js. Målet er mest mulig variasjon:
// alle temaene jevnt fordelt, aldri samme tema tett på seg selv, alle variantene i bruk, og nok nivåer av hvert tema til at alle
// planløsningene kommer (de går på rundgang, gen/noclip-levels.js). Brevene som beskriver et sted, låser temaet der (ANCHORS), og
// de første gangene et tema dukker opp, står det i et brev («A pool», «I found a hotel» …): temaet kommer ikke før. Kjør på nytt
// (node scripts/plan-noclip-levels.mjs) når temaer, varianter eller brev endres – og kjør så scripts/plan-noclip-specials.mjs.
import { writeFileSync } from 'node:fs';
import { VARIANTS } from '../src/gen/variants.js';
import { seamLift } from '../src/gen/seam-kinds.js';

const LEVELS = 100;

/** Hvor mange nivåer hvert tema får (sum 100). Level 0 er hjemmet og får flest; betongsalene er et påskeegg. */
const COUNT = { backrooms: 16, office: 11, pool: 9, hotel: 8, mall: 7, school: 7, ward: 6, garage: 6, basement: 6, playroom: 12, airport: 6, meadow: 4, concrete: 2 };

/**
 * Nivåer som må være et bestemt tema (eventuelt en variant): første gang et sted nevnes i brevene, og brevene som er helt bundet
 * til stedet (møbelbutikken, The Deep End, gate 0, barnetegningen, de hundre brevene, det grunne bassenget). Andre brev som nevner
 * hvor de er, skrives slik at de passer temaet planen gir (gen/letters-text-*.js).
 */
const ANCHORS = {
  1: ['backrooms:classic', 'gult og summende, ved butikken'],
  11: ['pool:classic', 'det første bassenget'],
  16: ['hotel', 'hotellet med bjella'],
  25: ['airport', 'flyplassen'],
  29: ['school', 'skolen'],
  35: ['basement', 'kjelleren'],
  41: ['ward', 'sykehuset'],
  42: ['concrete', 'betongsalene (gen/concrete-halls.js)'],
  48: ['mall', 'møbelbutikken i senteret'],
  52: ['pool:deep', 'vannet når taket'],
  62: ['airport', 'gate 0'],
  72: ['playroom', 'barnetegningen'],
  81: ['hotel', 'hundre brev på gulvet (et åpent rom)'],
  83: ['concrete', 'betongsalene igjen'],
  86: ['pool:pastel', 'det grunne bassenget'],
  100: ['backrooms:classic', 'døren tilbake'],
};

/** Første nivå temaet kan stå på (brevet der er første gang det nevnes). Landskapet: etter de rolige første nivåene. */
const FIRST = { pool: 11, hotel: 16, airport: 25, school: 29, basement: 35, ward: 41, meadow: 12 };
/** Minst så mange nivåer mellom to av samme tema (Level 0 er det mest av, så det kan komme oftere). */
const GAP = { backrooms: 3 };
const gapOf = (theme) => GAP[theme] ?? 5;
/** De rolige første nivåene: bare de vanlige variantene. */
const CALM = 10;
const CALM_VARIANTS = { backrooms: ['classic', 'harsh'], office: ['classic', 'cubicles', 'daylight'] };
/** Rekkefølgen variantene går på rundgang i (de vanlige først). */
const VARIANT_ORDER = {
  backrooms: ['classic', 'harsh', 'damp', 'vast', 'dim'], // ikke maze (noclip: false i gen/variants.js): der den sto, er REPLACE 24 og 49
  office: ['classic', 'cubicles', 'daylight', 'retro', 'night', 'gutted'],
  pool: ['classic', 'pastel', 'grotto', 'deep', 'cathedral', 'night'],
};

const themeOf = (entry) => entry.split(':')[0];
/** Den jevne takten: hvor mange nivåer det ideelt er mellom to av samme tema. */
const IDEAL = Object.fromEntries(Object.entries(COUNT).map(([t, n]) => [t, (LEVELS - (FIRST[t] ?? 1) + 1) / n]));
/** Landskapet trenger flate overganger på begge sider (gen/zones.js meadowZone). */
const allowed = (theme, depth) => depth >= (FIRST[theme] ?? 1) && (theme !== 'meadow' || (!seamLift(depth - 1) && !seamLift(depth) && depth < LEVELS));

function plan(tie) {
  const out = Array(LEVELS + 1).fill(null);
  const left = { ...COUNT };
  for (const [d, [entry]] of Object.entries(ANCHORS)) {
    out[d] = entry;
    left[themeOf(entry)]--;
  }
  const last = {};
  for (let d = 1; d <= LEVELS; d++) {
    if (out[d]) { // låst av et brev: avstanden gjelder ikke mellom to låste
      last[themeOf(out[d])] = d;
      continue;
    }
    // Neste låste nivå med samme tema må også få avstand.
    const nextAnchor = (t) => Object.keys(ANCHORS).map(Number).filter((a) => a > d && themeOf(ANCHORS[a][0]) === t)[0];
    const candidates = Object.keys(left).filter((t) => left[t] > 0 && allowed(t, d)
      && (!last[t] || d - last[t] >= gapOf(t)) && (!nextAnchor(t) || nextAnchor(t) - d >= gapOf(t))
      && themeOf(out[d - 1] ?? '') !== t && themeOf(out[d + 1] ?? '') !== t);
    if (!candidates.length) {
      stuck = Math.max(stuck, d);
      return null;
    }
    // Hvert tema har sin jevne takt (IDEAL): det som har ventet lengst i forhold til den, kommer – men et tema som ellers ikke
    // rekker alle sine (like mange igjen som ledige nivåer der det kan stå), går foran.
    const free = (t) => {
      let n = 0;
      for (let k = d; k <= LEVELS; k++) if (!out[k] && allowed(t, k)) n++;
      return n;
    };
    const waited = (t) => (d - (last[t] ?? (FIRST[t] ?? 1) - IDEAL[t])) / IDEAL[t];
    const score = (t) => (left[t] >= free(t) ? 100 : 0) + waited(t) + tie(t, d) * 0.3;
    const t = candidates.sort((a, b) => score(b) - score(a))[0];
    out[d] = t;
    left[t]--;
    last[t] = d;
  }
  return Object.values(left).every((n) => n === 0) ? out : null;
}

/**
 * Satt inn for hånd etter planen, så resten av de hundre nivåene (og brevene som passer til dem) er som før: de sjeldne nivåene
 * (gen/rare-levels.js) og de nyere bassengene. Hvert sted er valgt så brevet der passer: The Lido på et nivå med et brev som ikke
 * sier noe om lyset, cisternen der den høye alltid er ett rom bak, glassbroen der gangene endrer lengde, dampbadet der lysene er
 * mørkere, og dynene der det har vært stille (og overgangene er flate, som landskapet trenger). Trapperommet har etasjer, og
 * områdene i Noclip har bare én, så det er ikke her.
 */
const REPLACE = {
  18: ['pool:lido', 'The Lido'],
  67: ['cistern', 'cisternen (gen/cistern.js)'],
  71: ['skybridge', 'glassbroen (gen/skybridge.js)'],
  74: ['pool:steam', 'The Steam Baths'],
  90: ['dunes', 'dynene (gen/dunes.js)'],
  // Der de to labyrintene i Level 0 (The Yellow Maze) var: de fikk planløsningen fra varianten, ikke fra rundgangen, så de andre
  // nivåene er som før. Snøfeltet står der et sykehusnivå var – flatt (utendørs trenger flate overganger, som landskapet), uten
  // spesialrom og ting fra brevet som trenger vegger, og uten å flytte rundgangen for de andre (som 24 og 49).
  24: ['atrium', 'glassgården (gen/atrium.js)'],
  49: ['lot', 'parkeringsplassen (gen/empty-lot.js)'],
  96: ['whiteout', 'snøfeltet (gen/whiteout.js)'],
  // Biblioteket der to kontornivåer og et hotellnivå var (gen/noclip-levels.js LIBRARY_LEVELS): brevene der nevner ikke stedet.
  21: ['library', 'biblioteket'],
  30: ['library', 'biblioteket (lesesalene)'],
  93: ['library', 'biblioteket (magasinet)'],
};


/** Alle variantene skal være brukt (etter REPLACE). */
function checkVariants(out) {
  for (const [t, list] of Object.entries(VARIANTS)) {
    const used = new Set(out.slice(1).filter((e) => e.startsWith(`${t}:`)).map((e) => e.split(':')[1]));
    const missing = list.filter((v) => v.noclip !== false).map((v) => v.id).filter((id) => !used.has(id)); // noclip: false er ikke med
    if (missing.length) throw new Error(`${t}: ${missing.join(', ')} er ikke brukt`);
  }
}

/** Variantene: på rundgang per tema, den som er brukt minst og ikke den samme som forrige gang; de låste står. */
function variants(out) {
  const used = {};
  const previous = {};
  for (let d = 1; d <= LEVELS; d++) {
    const [t, fixed] = out[d].split(':');
    if (!VARIANTS[t]) continue;
    used[t] ??= {};
    let v = fixed;
    if (!v) {
      const pool = d <= CALM && CALM_VARIANTS[t] ? CALM_VARIANTS[t] : VARIANT_ORDER[t];
      // Ikke samme variant som en låst like etter (nivå 100 er classic, men det skal ikke stenge den ute på nivå 9).
      const ahead = Object.keys(ANCHORS).map(Number).find((a) => a > d && a - d <= 12 && out[a].startsWith(`${t}:`));
      const options = pool.filter((id) => id !== previous[t] && (!ahead || out[ahead] !== `${t}:${id}`));
      v = options.sort((a, b) => (used[t][a] ?? 0) - (used[t][b] ?? 0) || pool.indexOf(a) - pool.indexOf(b))[0];
      out[d] = `${t}:${v}`;
    }
    used[t][v] = (used[t][v] ?? 0) + 1;
    previous[t] = v;
  }
  for (const [t, list] of Object.entries(VARIANT_ORDER)) {
    const missing = list.filter((id) => !used[t]?.[id]);
    if (missing.length) throw new Error(`${t}: ${missing.join(', ')} er ikke brukt`);
  }
  return out;
}

let out = null;
let stuck = 0;
for (let seed = 1; seed < 5000 && !out; seed++) {
  const tie = (t, d) => (((t.length * 7919 + d * 104729 + seed * 1299709) >>> 0) % 1000) / 1000;
  out = plan(tie);
}
if (!out) throw new Error(`fant ingen plan som oppfyller kravene (kom lengst til nivå ${stuck})`);
out = variants(out);
for (const [d, [entry]] of Object.entries(REPLACE)) out[d] = entry;
checkVariants(out);

const lines = [];
for (let d = 1; d <= LEVELS; d += 5) {
  const row = out.slice(d, d + 5).map((e) => `'${e}'`).join(', ');
  const notes = Array.from({ length: 5 }, (_, k) => d + k).filter((k) => ANCHORS[k] || REPLACE[k]).map((k) => `${k} ${(ANCHORS[k] ?? REPLACE[k])[1]}`);
  lines.push(`  ${row},${notes.length ? ` // ${notes.join(' · ')}` : ''}`);
}
writeFileSync('src/gen/noclip-plan.js', `// Temaet (og varianten) på hvert av de hundre nivåene i Noclip (gen/noclip-levels.js), laget av scripts/plan-noclip-levels.mjs:
// jevnt fordelt, aldri samme tema tett på seg selv, alle variantene, og brevene som beskriver et sted, der de henger. Kjør skriptet
// på nytt i stedet for å endre her (og så scripts/plan-noclip-specials.mjs). Ren data.
export const PLAN = [
${lines.join('\n')}
];
`);
const count = {};
for (const e of out.slice(1)) count[themeOf(e)] = (count[themeOf(e)] ?? 0) + 1;
console.log(JSON.stringify(count));
