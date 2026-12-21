// Ideer fra Pool Day i resten av simulatoren: bølger som innstilling i rommet (Waves: lagres, dempes mot kanten, det som flyter følger
// dem), lekebåten man kan styre i alle rom (world/floaters.js steered/helm), og i Noclip nattbassenget (52) og fjellutsikten (40, 85).
import { describe, expect, it } from 'vitest';
import { createLevel, TILE, LIGHT } from '../src/core/level.js';
import { levelToJSON, levelFromJSON } from '../src/core/serialize.js';
import { roomSwell, waterFade, SWELL } from '../src/world/swell.js';
import { Floaters } from '../src/world/floaters.js';
import { noclipAmbience, AMBIENCE } from '../src/gen/noclip-ambience.js';
import { collectLights } from '../src/world/lighting.js';
import { NOTES } from '../src/gen/story-more.js';
import { STORY } from '../src/gen/story.js';

/** Et rom med et basseng på 6 × 6 ruter og en lekebåt midt i. */
function poolRoom() {
  const level = createLevel({ theme: 'pool', w: 12, h: 12 });
  for (let z = 1; z < 11; z++) for (let x = 1; x < 11; x++) level.tiles[z * 12 + x] = z >= 3 && z <= 8 && x >= 3 && x <= 8 ? TILE.WATER : TILE.FLOOR;
  level.objects = [{ id: 'toyboat', x: 5, z: 5, rot: 2 }, { id: 'duck', x: 7, z: 7, rot: 0 }];
  return level;
}

describe('bølger i rommet', () => {
  it('lagres med rommet (0–3), og et rom uten er stille', () => {
    const level = poolRoom();
    level.waves = 2;
    expect(levelFromJSON(levelToJSON(level)).waves).toBe(2);
    expect(roomSwell({ waves: 2 })).toBe(SWELL.LEVELS[2].amp);
    level.waves = 0;
    expect(levelToJSON(level).waves).toBeUndefined();
    expect(levelFromJSON({ ...levelToJSON(level), waves: 9 }).waves).toBe(0);
    expect(roomSwell({})).toBe(0);
  });

  it('dempes mot kanten av vannet, uansett form', () => {
    const level = poolRoom();
    const isWater = (x, z) => level.tiles[z * 12 + x] === TILE.WATER;
    expect(waterFade(isWater, 6, 6)).toBe(1);
    expect(waterFade(isWater, 3.02, 6)).toBeLessThan(0.1);
    expect(waterFade(isWater, 3 + SWELL.EDGE / 2, 6)).toBeCloseTo(0.5);
    expect(waterFade(isWater, 1.5, 1.5)).toBe(0); // på gulvet
  });

  it('det som flyter, ligger på bølgene og vipper etter dem', () => {
    const f = new Floaters(poolRoom());
    const flat = f.poses();
    f.wave = { lift: () => 0.2, slope: () => [0, 0.3] };
    const wavy = f.poses();
    wavy.forEach((p, k) => expect(p.y).toBeCloseTo(flat[k].y + 0.2));
    expect(wavy.some((p) => Math.abs(p.roll) > 0.05 || Math.abs(p.tilt - flat[wavy.indexOf(p)].tilt) > 0.05)).toBe(true);
  });
});

describe('lekebåten i alle rom', () => {
  it('kjører med roret dit baugen peker, og holder seg i vannet', () => {
    const f = new Floaters(poolRoom());
    const boat = f.bodies.find((b) => b.id === 'toyboat');
    expect(boat).toBeTruthy();
    f.steered = boat;
    f.helm = { throttle: 1, steer: 0 };
    const [x0, z0] = [boat.x, boat.z];
    const [hx, hz] = [Math.sin(boat.yaw), Math.cos(boat.yaw)];
    for (let k = 0; k < 40; k++) f.step(1 / 60);
    expect((boat.x - x0) * hx + (boat.z - z0) * hz).toBeGreaterThan(0.1); // fram langs baugen
    for (let k = 0; k < 600; k++) f.step(1 / 60);
    expect(boat.x >= 3 && boat.x <= 9 && boat.z >= 3 && boat.z <= 9).toBe(true); // spretter av kanten
  });
});

describe('Noclip: nattbassenget og fjellutsikten', () => {
  it('52: taklampene er slukket, og lyset kommer fra bassengene', () => {
    const level = poolRoom();
    level.lights[1 * 12 + 1] = LIGHT.ON;
    noclipAmbience(level, AMBIENCE.NIGHT_POOL);
    expect(level.lights[1 * 12 + 1]).toBe(LIGHT.BROKEN);
    expect(level.poolGlow).toBe(AMBIENCE.POOL_GLOW);
    const lights = collectLights(level);
    expect(lights.some((l) => l.rgb && l.y < 0)).toBe(true);
    expect(lights.some((l) => !l.object && l.state === LIGHT.ON)).toBe(false);
  });

  it('16, 85 og 91: fjellene i vinduene; på 40 (tårnet i betongbyen) en lapp om byen', () => {
    for (const depth of AMBIENCE.MOUNTAIN_VIEWS) expect(noclipAmbience(createLevel({ theme: 'office' }), depth).view).toBe('alpine');
    expect(noclipAmbience(createLevel({ theme: 'office' }), 41).view).toBeUndefined();
    const note = STORY[39].find((s) => s.id === 'note');
    expect(NOTES[note.v].text).toMatch(/city/);
  });
});
