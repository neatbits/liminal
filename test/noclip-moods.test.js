// De hundre nivåene i Noclip med hver stemning man kan velge (gen/noclip.js NOCLIP_MOOD_CHOICES). Stemningen endrer nivået
// (gen/moods.js moodLevel: døde lys, mørke deler, «Make it wrong», krypeganger) før gangene, brevet og tingene legges inn, så det man
// velger, gir et litt annet nivå. De andre testene bygger bare standardstemningen (Uncanny); her bygges hvert nivå der valget gir en
// annen stemning, og alt som er planlagt der, skal være på plass: brevet, tingene fra brevet, den høye, telefonen, den låste døren med
// nøkkelen – og veien gjennom til fots, uten at deler av nivået er murt inne.
import { describe, expect, it } from 'vitest';
import { NOCLIP_LEVELS, LAST_LEVEL } from '../src/gen/noclip-levels.js';
import { makeZone, SEAM } from '../src/gen/zones.js';
import { markWall, noclipMood, NOCLIP_MOODS, NOCLIP_MOOD_CHOICES, NOCLIP_DEFAULT_MOOD } from '../src/gen/noclip.js';
import { walkReach, openShare } from '../src/gen/zone-paths.js';
import { carriedLevel } from '../src/gen/city-cablecar.js'; // taubanen (91): kabinen bærer en over løpet
import { STORY } from '../src/gen/story.js';
import { LETTER } from '../src/gen/letters.js';
import { PHONE_LEVELS, LOCK_LEVELS } from '../src/gen/noclip-things.js';
import { reachableCells } from '../src/gen/tapes.js';
import { objectFits } from '../src/core/objects.js';
import { ceilingAt } from '../src/core/heights.js';

/**
 * Andelen av gulvet man når fra inngangen når bare vegger stenger (gen/zone-paths.js openShare). Før ble deler av nivået murt inne av
 * gangene ved kantene (nivå 13, 31, 50: under halvparten); resten nå er rutene mellom pultene og delevegger i kontorlandskapene.
 */
const OPEN_SHARE = 0.85;

/** Alt som er planlagt på nivå nr. index (0 = det første), med stemningen mood. */
function checkZone(index, mood, label) {
  const zone = makeZone({ index, mood, letter: index });
  const { level } = zone;
  const depth = index + 1;
  const plan = NOCLIP_LEVELS[index];
  expect(level.theme, label).toBe(plan.theme);
  if (plan.variant) expect(level.variant, label).toBe(plan.variant);
  expect(level.objects.filter((o) => o.id === LETTER.ID).map((o) => o.n), `${label}: brevet`).toEqual([index]);
  for (const item of STORY[index] ?? []) if (item.id) expect(level.objects.some((o) => o.id === item.id), `${label}: ${item.id}`).toBe(true);
  for (const o of level.objects) expect(objectFits(level, o), `${label}: ${o.id} ${o.x},${o.z}`).toBe(true);
  const tall = level.objects.find((o) => o.id === 'tallone');
  if (STORY[index]?.some((i) => i.id === 'tallone')) {
    expect(tall.vanish, `${label}: den høye`).toBe(true);
    expect(tall.x >= SEAM.S && tall.x < level.w - SEAM.S, `${label}: den høye, ikke i gangene`).toBe(true);
    expect(2.4 * (tall.scale ?? 1), `${label}: den høye, under taket`).toBeLessThan(ceilingAt(level, tall.x, tall.z));
  }
  if (PHONE_LEVELS.includes(depth)) expect(level.objects.some((o) => o.id === 'deskphone' && o.ring), `${label}: telefonen`).toBe(true);
  if (!index) markWall(level);
  const from = index ? [SEAM.S / 2 + 1.5, zone.entry + 1.5] : [level.spawn.x, level.spawn.z];
  const goal = [level.w - SEAM.S, zone.exit + 1];
  expect(walkReach(carriedLevel(level), ...from)[goal[1] * level.w + goal[0]], `${label}: veien gjennom`).toBe(1);
  // Visningsgalleriet i nivå 55 (poolday) ser inn i svømmehallen gjennom glassvegg – hallen bak glasset skal ikke nås til fots.
  if (level.theme !== 'poolday') expect(openShare(carriedLevel(level), ...from), `${label}: ikke murt inne`).toBeGreaterThan(OPEN_SHARE);
  if (!LOCK_LEVELS.includes(depth)) return;
  // Den låste døren: aldri på veien videre, og nøkkelen ligger der man når uten den.
  expect(level.locks?.length, `${label}: den låste døren`).toBe(1);
  const door = level.locks[0];
  const shut = reachableCells(level, SEAM.S + 0.5, zone.entry + 1.5, new Set([door]));
  expect(shut[(zone.exit + 1) * level.w + level.w - SEAM.S - 1], `${label}: veien videre med døren låst`).toBe(1);
  const key = level.objects.find((o) => o.id === 'key' && o.opens === door);
  expect(key && shut[key.z * level.w + key.x], `${label}: nøkkelen`).toBe(1);
}

describe('de hundre nivåene med hver stemning man kan velge (gen/noclip.js noclipMood)', () => {
  it('standardstemningen er den sterkeste nivåene bygges med, så de andre testene dekker den; Nightmare bygges likt', () => {
    expect(NOCLIP_DEFAULT_MOOD).toBe(NOCLIP_MOODS.at(-1)[1]);
    for (let d = 1; d <= LAST_LEVEL; d++) expect(noclipMood(d, 'nightmare'), `nivå ${d}`).toBe(noclipMood(d));
  });

  for (const cap of NOCLIP_MOOD_CHOICES.filter((id) => id !== NOCLIP_DEFAULT_MOOD && id !== 'nightmare')) {
    it(`${cap}: alt som er planlagt, er på plass, og man kommer gjennom til fots`, () => {
      let built = 0;
      for (let index = 0; index < LAST_LEVEL; index++) {
        const mood = noclipMood(index + 1, cap);
        if (mood === noclipMood(index + 1)) continue; // samme nivå som med standardstemningen (noclip-levels.test.js)
        checkZone(index, mood, `${cap}, nivå ${index + 1} (${NOCLIP_LEVELS[index].theme}, ${mood})`);
        built++;
      }
      expect(built).toBeGreaterThan(70);
    }, 300000);
  }
});
