// Mezzaninen i Noclip (gen/mezzanine.js, nivå MEZZANINE.DEPTH): man går bare oppe på mezzaninen rundt salen, gangene inn og ut
// ligger der oppe (zoneBase, raiseSeams), nabonivåene står så mye høyere (lift), og nede står stolen, den høye og ekspeditøren.
import { describe, expect, it } from 'vitest';
import { MEZZANINE, mezzanineLevel } from '../src/gen/mezzanine.js';
import { makeZone, zoneBase, SEAM } from '../src/gen/zones.js';
import { noclipLevel } from '../src/gen/noclip-levels.js';
import { seamSpec } from '../src/gen/seam-kinds.js';
import { walkReach } from '../src/gen/zone-paths.js';
import { railSides } from '../src/core/railings.js';
import { floorAt } from '../src/core/heights.js';
import { TILE } from '../src/core/level.js';
import { TIP } from '../src/core/object-tip.js';
import { objectFits, objectPose } from '../src/core/objects.js';
import { mulberry32 } from '../src/core/rng.js';
import { collectLights } from '../src/world/lighting.js';

const D = MEZZANINE.DEPTH;

describe('mezzaninen', () => {
  it('er et fast nivå i Noclip, med flate ganger inn og ut (ingen trapp, vann eller krypegang)', () => {
    expect(noclipLevel(D)).toMatchObject({ theme: 'backrooms', layout: 'mezzanine' });
    for (const t of [D - 1, D]) expect(seamSpec(t, 100)).toMatchObject({ lift: 0 });
    for (const t of [D - 1, D]) expect(seamSpec(t, 100).wade || seamSpec(t, 100).crawl).toBeFalsy();
    expect(zoneBase(D)).toBe(MEZZANINE.FLOOR);
    expect(zoneBase(D - 1)).toBe(0);
  });

  it('salen nede: ekspeditøren hviler i en seng, stolen midt på gulvet vendt mot den, og den høye står vakt ved hodeenden', () => {
    const level = mezzanineLevel(mulberry32(3), 'Level 97', { margin: SEAM.S });
    const by = (id) => level.objects.find((o) => o.id === id);
    for (const id of ['woodenchair', 'tallone', 'cashier', 'double_bed']) expect(floorAt(level, by(id).x, by(id).z), id).toBe(0);
    for (const o of level.objects) expect(objectFits(level, o), o.id).toBe(true);
    expect(by('tallone').vanish).toBe(true);
    const [bed, c, t] = [by('double_bed'), by('cashier'), by('tallone')];
    expect(c).toMatchObject({ x: bed.x, z: bed.z, rot: bed.rot, tip: TIP.BACK, still: true, inBed: 'double_bed' });
    expect(objectPose(level, c).y).toBeCloseTo(MEZZANINE.BED, 2); // oppå madrassen
    expect(Math.abs(t.x - bed.x) + Math.abs(t.z - bed.z)).toBeLessThanOrEqual(3);
    const [hx0, hz0, hx1, hz1] = level.mezzanine.hall;
    expect(Math.abs(by('woodenchair').x - (hx0 + hx1) / 2)).toBeLessThanOrEqual(1);
    expect(Math.abs(by('woodenchair').z - (hz0 + hz1) / 2)).toBeLessThanOrEqual(1);
  });

  it('lyset i salen bakes fra lavt over gulvet (level.hang), ellers ble gulvet nede mørkt', () => {
    const level = mezzanineLevel(mulberry32(3), 'Level 97', { margin: SEAM.S });
    const hall = collectLights(level).filter((l) => !l.up && level.below[l.cz * level.w + l.cx]); // armaturene, ikke sprettlyset
    expect(hall.length).toBeGreaterThan(30);
    for (const l of hall) expect(l.low).toBeLessThan(MEZZANINE.HANG);
  });

  it('i Noclip: gangene oppe på mezzaninen, man når gangen ut rundt salen men aldri ned i den, og alt plassert står oppe', () => {
    const zone = makeZone({ index: D - 1, letter: D });
    const l = zone.level;
    expect(floorAt(l, 2, zone.entry + 1)).toBe(MEZZANINE.FLOOR);
    expect(floorAt(l, l.w - 2, zone.exit + 1)).toBe(MEZZANINE.FLOOR);
    // Det neste nivået står så mye høyere (minus gangene der: 98 er i byen, 2 m opp), og denne så mye lavere enn den før.
    expect(zone.lift).toBe(MEZZANINE.FLOOR - zoneBase(D + 1));
    expect(makeZone({ index: D - 2 }).lift).toBe(zoneBase(D - 1) - MEZZANINE.FLOOR);
    const reach = walkReach(l, 1.5, zone.entry + 1.5);
    expect(reach[(zone.exit + 1) * l.w + l.w - 2]).toBe(1);
    let below = 0;
    for (let i = 0; i < reach.length; i++) if (reach[i] && l.below[i]) below++;
    expect(below).toBe(0);
    // Vern langs hele kanten mot salen.
    const [hx0, hz0, hx1] = l.mezzanine.hall;
    for (let x = hx0; x <= hx1; x++) expect(railSides(l, x, hz0 - 1).some((s) => s.kind === 'guard'), `x ${x}`).toBe(true);
    for (const o of l.objects.filter((q) => q.gateSpot || ['letter', 'radio'].includes(q.id))) expect(floorAt(l, o.x, o.z), o.id).toBe(MEZZANINE.FLOOR);
    expect(l.tiles.some((t) => t === TILE.PILLAR)).toBe(false); // stemningens endringer holdes utenfor
  });
});
