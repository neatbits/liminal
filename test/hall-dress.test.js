// Innredningen i de store salene (gen/hall-trim.js, arrivals-hall.js, arcade-halls.js, furnish-ward.js): pynten sitter på vegg og tak,
// alt får plass, neonet gir lys i sin egen farge, og det som skal ses, vender riktig vei.
import { describe, expect, it } from 'vitest';
import { createLevel, TILE, LIGHT } from '../src/core/level.js';
import { FACING, glowSources, objectFits, OBJECTS } from '../src/core/objects.js';
import { DRESS_OBJECTS, NEON } from '../src/core/object-catalog-dress.js';
import { trimHall } from '../src/gen/hall-trim.js';
import { bedside } from '../src/gen/furnish-ward.js';
import { face } from '../src/gen/craft-kit.js';
import { makeZone } from '../src/gen/zones.js';
import { buildProp, propKey } from '../src/world/props.js';
import { ledFaces } from '../src/core/leds.js';

const room = (w, h, height) => {
  const level = createLevel({ theme: 'school', w, h, height });
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) level.tiles[z * w + x] = x && z && x < w - 1 && z < h - 1 ? TILE.FLOOR : TILE.WALL;
  return level;
};
const of = (level, id) => level.objects.filter((o) => o.id === id);
const zone = (depth) => makeZone({ index: depth - 1, letter: depth - 1 }).level;

describe('bjelker, pilastre og kanaler', () => {
  it('hel sal: en pilaster på hver side av hver bjelke, og bjelken spenner fra vegg til vegg', () => {
    const level = room(30, 14, 6);
    trimHall(level, [1, 1, 28, 12], { ducts: [4] });
    const beams = of(level, 'ceilingbeam');
    expect(beams.length).toBe(3);
    expect(beams.every((b) => b.v === 12)).toBe(true);
    expect(of(level, 'pilaster').map((p) => p.x).sort((a, b) => a - b)).toEqual(beams.flatMap((b) => [b.x, b.x]));
    expect(of(level, 'duct')).toHaveLength(1);
    expect(level.objects.every((o) => objectFits(level, o))).toBe(true);
  });

  it('lavt tak: ingen bjelker; vinduer, lamper og LED går foran', () => {
    const low = room(30, 14, 3);
    trimHall(low, [1, 1, 28, 12], { ducts: [4] });
    expect([of(low, 'ceilingbeam').length, of(low, 'duct').length]).toEqual([0, 0]);
    const level = room(30, 14, 6);
    for (let x = 0; x < 30; x++) { level.meta[x] = 1; level.leds[13 * 30 + x] = 2; }
    level.lights[6 * 30 + 5] = LIGHT.ON;
    trimHall(level, [1, 1, 28, 12]);
    expect(of(level, 'pilaster')).toHaveLength(0);
    expect(of(level, 'ceilingbeam').some((b) => b.x === 5)).toBe(false);
  });
});

describe('gjenstandene', () => {
  it('hver av dem har en nøkkel og en størrelse som stemmer med katalogen i bredden', () => {
    const level = room(30, 14, 6);
    for (const [id, def] of Object.entries(DRESS_OBJECTS)) expect(propKey(def, level, { id, x: 5, z: 5, rot: 0 }).split(':')[0]).toBe(def.build);
    // De uten lerret kan bygges i Node.
    for (const key of ['pilaster:school:60', 'ceilingbeam:airport:12', 'duct:20', 'walkbelt', 'walkrail', 'pupildesk', 'pupilchair', 'ivstand', 'bedcurtain:0', 'neonring:2', 'neonwave:1']) {
      const [w, h, d] = DRESS_OBJECTS[key.split(':')[0]].size, box = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
      for (const part of buildProp(key)) {
        if (part.overhang) continue;
        part.geometry.computeBoundingBox();
        const { min, max } = part.geometry.boundingBox;
        ['x', 'y', 'z'].forEach((k, i) => { box[i * 2] = Math.min(box[i * 2], min[k]); box[i * 2 + 1] = Math.max(box[i * 2 + 1], max[k]); });
      }
      expect(box[1] - box[0], `${key} bredde`).toBeLessThanOrEqual(w + 0.06);
      expect(box[5] - box[4], `${key} dybde`).toBeLessThanOrEqual(d + 0.06);
      if (!['pilaster', 'ceilingbeam', 'duct'].includes(key.split(':')[0])) expect(box[3], `${key} høyde`).toBeLessThanOrEqual(h + 0.06);
    }
  });

  it('neonet lyser i fargen til utgaven', () => {
    const level = room(12, 12, 5);
    level.objects = NEON.map((_, v) => ({ id: 'neonring', x: 2 + v * 2, z: 5, rot: 0, v }));
    expect(glowSources(level).map((g) => g.hex)).toEqual(NEON);
  });

  it('face vender forsiden mot målet', () => {
    for (const [dx, dz] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) expect(FACING[face(dx, dz)]).toEqual([Math.sign(dx), Math.sign(dz)]);
  });

  it('sengen får panel over, forheng ved siden av og drypp', () => {
    const level = room(12, 12, 3);
    level.objects = [{ id: 'hospitalbed', x: 4, z: 1, rot: 0 }];
    bedside(level, 4, 1, 0, { number: 3, curtain: 0, drip: true });
    expect(level.objects.map((o) => o.id)).toEqual(['hospitalbed', 'bedpanel', 'bedcurtain', 'ivstand']);
  });
});

describe('nivåene', () => {
  it('37: rullebånd, tre bagasjebånd med skjerm, og gater med hvert sitt nummer', () => {
    const level = zone(37);
    expect(of(level, 'carousel')).toHaveLength(3);
    expect(of(level, 'bagscreen')).toHaveLength(3);
    expect(of(level, 'walkbelt').length).toBeGreaterThan(8);
    const gates = of(level, 'gatedoor').map((o) => o.v);
    expect(new Set(gates).size).toBe(gates.length);
    expect(gates.length).toBeGreaterThanOrEqual(5);
  }, 60000);

  it('60 og 73: lyset kommer fra neonet, og LED-stripene sitter på veggen', () => {
    for (const depth of [60, 73]) {
      const level = zone(depth);
      expect(of(level, 'neonring').length).toBeGreaterThanOrEqual(5);
      expect(of(level, 'prizewall').length).toBe(3);
      expect(ledFaces(level).length).toBeGreaterThan(30);
      expect(level.objects.length).toBeLessThan(400);
    }
  }, 60000);

  it('29 og 80: elevene har pulter, og stolen vender mot pulten', () => {
    for (const depth of [29, 80]) {
      const level = zone(depth);
      expect(of(level, 'pupildesk').length).toBeGreaterThanOrEqual(40);
      const ok = of(level, 'pupilchair').filter((c) => of(level, 'pupildesk').some((d) => d.x === c.x + FACING[c.rot][0] && d.z === c.z + FACING[c.rot][1]));
      expect(ok.length).toBeGreaterThanOrEqual(of(level, 'pupilchair').length - 1);
    }
    expect(OBJECTS.pupildesk.surface).toBeGreaterThan(0.7);
  }, 60000);
});
