// Planlegger spesialrommene i de hundre nivåene i Noclip (gen/noclip-levels.js) og skriver gen/noclip-specials.js.
// For hvert nivå som skal ha et spesialrom (to av tre fra CALM.SPECIALS), prøves hver type som passer temaet; så fordeles de
// grådig: den som er brukt minst og ikke de siste RECENT nivåene. Kjør på nytt (node scripts/plan-noclip-specials.mjs) når
// genereringen eller nivåene endres – noclip-levels.test.js sier fra når et planlagt spesialrom ikke lenger får plass.
import { writeFileSync } from 'node:fs';
import { zoneLevel } from '../src/gen/zones.js';
import { NOCLIP_LEVELS, CALM, levelSeed } from '../src/gen/noclip-levels.js';
import { SPECIALS } from '../src/gen/special-rooms.js';
import { NO_SPECIALS } from '../src/gen/specials.js';
import { isScene } from '../src/gen/noclip-scenes.js';
import { mulberry32 } from '../src/core/rng.js';

const RECENT = 8; // nivåer før samme type kan komme igjen
const MAX = 3; // ganger samme type høyst brukes (heller et nivå uten spesialrom)
const suits = (s, theme) => (!s.themes || s.themes.includes(theme)) && !s.not?.includes(theme) && !NO_SPECIALS.includes(theme);
const SKIP = new Set([77, 97]); // trampolineparken (77) og mezzaninen (97) står rene
const slots = NOCLIP_LEVELS.filter((l) => l.depth >= CALM.SPECIALS && !SKIP.has(l.depth) && !isScene(l.layout) && !NO_SPECIALS.includes(l.theme));

// Hvilke typer får plass på hvert nivå (nivået lages med bare den typen, som Noclip lager det).
const feasible = new Map();
for (const l of slots) {
  const ok = [];
  for (const s of SPECIALS.filter((q) => suits(q, l.theme))) {
    l.special = [s.id];
    if ((zoneLevel(l.depth, mulberry32(levelSeed(l.depth))).specials ?? []).includes(s.id)) ok.push(s.id);
  }
  feasible.set(l.depth, ok);
  process.stdout.write(`${l.depth}:${ok.length} `);
}
console.log();

// Fordelingen: minst brukt først, ikke nylig brukt, og de sjeldne (som passer få steder) før de som passer overalt.
const count = Object.fromEntries(SPECIALS.map((s) => [s.id, 0]));
const lastAt = {};
const places = Object.fromEntries(SPECIALS.map((s) => [s.id, [...feasible.values()].filter((ok) => ok.includes(s.id)).length]));
const plan = {};
for (const l of slots) {
  const options = feasible.get(l.depth).filter((id) => count[id] < MAX && !(l.depth - (lastAt[id] ?? -99) < RECENT));
  if (!options.length) continue;
  options.sort((a, b) => count[a] - count[b] || places[a] - places[b] || a.localeCompare(b));
  const id = options[0];
  plan[l.depth] = id;
  count[id]++;
  lastAt[id] = l.depth;
}

const lines = Object.entries(plan).map(([depth, id]) => `  ${depth}: '${id}',`);
writeFileSync('src/gen/noclip-specials.js', `// Spesialrommet på hvert nivå i Noclip (gen/noclip-levels.js): nivå → type (gen/special-rooms.js). Laget av
// scripts/plan-noclip-specials.mjs, som prøver hver type på hvert nivå og fordeler dem jevnt; kjør det på nytt når genereringen
// eller nivåene endres (noclip-levels.test.js sier fra). Nivåer som ikke står her, har ikke noe spesialrom. Ren data.
export const SPECIAL_PLAN = {
${lines.join('\n')}
};
`);
console.log(Object.keys(plan).length, 'spesialrom:', Object.entries(count).filter(([, n]) => n).map(([id, n]) => `${id} ${n}`).join(', '));
console.log('aldri:', Object.entries(count).filter(([, n]) => !n).map(([id]) => `${id} (passer ${places[id]} steder)`).join(', ') || '–');
