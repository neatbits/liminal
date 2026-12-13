// Alt i Noclip som er plassert på faste nivåer, og som prestasjoner eller historien teller på, skal faktisk stå der: alle tolv
// Surveyor-kassettene (Every frequency), alle tolv hvilehjørnene etter Ellis, tingene som dukker opp bak ryggen, og miniscenene
// (gen/noclip-vignettes.js) med mer enn én del. Før falt kassetten på nivå 35 bort i ryddingen av gangene, sporet på 82 sto på
// engen (utendørs: ingen spor), scenene med palmen i midten ble bare en palme, og tingen bak ryggen stengte mens den var usynlig.
import { describe, expect, it } from 'vitest';
import { makeZone } from '../src/gen/zones.js';
import { SURVEYOR_TAPES } from '../src/gen/surveyor-tapes.js';
import { ELLIS_TRACES } from '../src/gen/ellis-traces.js';
import { SHIFT_LEVELS } from '../src/gen/prop-interactions.js';
import { VIGNETTE_PLAN } from '../src/gen/noclip-vignettes.js';
import { walkReach } from '../src/gen/zone-paths.js';
import { objectColliders, objectFits } from '../src/core/objects.js';

const zones = new Map();
const zone = (depth) => {
  if (!zones.has(depth)) zones.set(depth, makeZone({ index: depth - 1, letter: depth - 1 }));
  return zones.get(depth);
};
/** Kan man gå bort til ruten (den selv eller en nabo: kassetten kan stå på et bord)? */
const nearby = (z, o) => {
  const { level } = z;
  const reach = walkReach(level, z.entry !== null ? 8.5 : level.spawn.x, z.entry !== null ? z.entry + 1.5 : level.spawn.z);
  return [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => reach[(o.z + dz) * level.w + o.x + dx]);
};

describe('samleobjektene i Noclip står der de skal', () => {
  it('alle tolv Surveyor-kassettene: plassert, passer og nås til fots', () => {
    expect(SURVEYOR_TAPES).toHaveLength(12);
    for (const { depth } of SURVEYOR_TAPES) {
      const z = zone(depth);
      const tape = z.level.objects.find((o) => o.surveyor === depth);
      expect(tape, `kassett nivå ${depth}`).toBeTruthy();
      expect(objectFits(z.level, tape), `passer nivå ${depth}`).toBe(true);
      expect(nearby(z, tape), `nås nivå ${depth}`).toBe(true);
    }
  }, 120000);

  it('alle tolv hvilehjørnene etter Ellis har kritt og en stol', () => {
    expect(Object.keys(ELLIS_TRACES)).toHaveLength(12);
    for (const depth of Object.keys(ELLIS_TRACES).map(Number)) {
      const { level } = zone(depth);
      expect(level.ellisMark, `kritt nivå ${depth}`).toBeTruthy();
      expect(level.objects.some((o) => o.ellisCamp), `stol nivå ${depth}`).toBe(true);
    }
  }, 120000);

  it('tingene bak ryggen og miniscenene står der, og scenene har mer enn én del', () => {
    for (const depth of Object.keys(SHIFT_LEVELS).map(Number)) {
      expect(zone(depth).level.objects.some((o) => o.shiftHidden), `bak ryggen nivå ${depth}`).toBe(true);
    }
    // Usynlig til den dukker opp bak en (view3d/noclip-props.js): ingen usynlig hindring i ganglinjen før det.
    const { level } = zone(Number(Object.keys(SHIFT_LEVELS)[0]));
    const hidden = level.objects.find((o) => o.shiftHidden);
    const blocks = () => objectColliders(level, hidden.x, hidden.z).length > 0;
    expect(blocks()).toBe(false);
    hidden.shiftShown = true;
    expect(blocks()).toBe(true);
    delete hidden.shiftShown;
    for (const [depth, kind] of Object.entries(VIGNETTE_PLAN)) {
      const parts = zone(Number(depth)).level.objects.filter((o) => o.vignette === kind);
      expect(parts.length, `${kind} nivå ${depth}`).toBeGreaterThanOrEqual(2);
    }
  }, 240000);
});
