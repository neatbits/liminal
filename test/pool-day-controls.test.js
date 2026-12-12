// Pool Day, det som kom etter selve rundgangen: kontrollbordet (flere ender, båndet som står, bobler og stråler), taklyset som følger
// lampene, vannet som renner over kanten ned i sklien, og lekebåten. Hallen og endene: pool-day.test.js.
import { describe, expect, it } from 'vitest';
import { poolDayLevel } from '../src/gen/pool-day.js';
import { slidePath } from '../src/core/slides.js';
import { DuckLoop, DUCKS } from '../src/world/duck-loop.js';
import { mulberry32 } from '../src/core/rng.js';
import { getTheme } from '../src/core/themes.js';

const loopFor = (level, seed = 1) => new DuckLoop(level.poolDay, slidePath(level, level.slides[0]).samples, mulberry32(seed));
describe('kontrollbordet', () => {
  it('flere ender i kasser (høyst DUCKS.COUNT), og de faller ned i det øvre bassenget', () => {
    const level = poolDayLevel();
    const loop = new DuckLoop(level.poolDay, slidePath(level, level.slides[0]).samples, mulberry32(2), 12);
    expect(loop.ducks).toHaveLength(12);
    const added = loop.add(12);
    expect(added.every((d) => d.state === 'drop' && d.into === 'upper' && d.y > loop.pools.upper.y)).toBe(true);
    expect(added.map((d) => d.i)).toEqual(Array.from({ length: 12 }, (_, k) => 12 + k));
    for (let f = 0; f < 120; f++) loop.update(1 / 60);
    expect(added.every((d) => d.state !== 'drop')).toBe(true);
    for (let k = 0; k < 20; k++) loop.add(12);
    expect(loop.ducks).toHaveLength(DUCKS.COUNT);
  });

  it('står båndet, går ingen nye ender opp – de samler seg i det store bassenget', () => {
    const level = poolDayLevel();
    const loop = loopFor(level, 4);
    for (let f = 0; f < 60 * 30; f++) loop.update(1 / 60);
    loop.beltSpeed = 0;
    const stuck = loop.ducks.filter((d) => d.state === 'belt').map((d) => [d, d.s]);
    for (let f = 0; f < 60 * 120; f++) loop.update(1 / 60);
    for (const [d, s] of stuck) expect(d.s).toBe(s); // de som sto på båndet, står der fortsatt
    expect(loop.ducks.filter((d) => d.state === 'belt')).toHaveLength(stuck.length);
    expect(loop.ducks.filter((d) => d.state === 'lower').length).toBeGreaterThan(DUCKS.COUNT * 0.6);
  });

  it('boblene står i det øvre bassenget, strålene lander i det store, og lampene sitter i veggene', async () => {
    const { streamAt, poolLamps, JETS } = await import('../src/world/pool-jets.js');
    const { basin, lower, bubbles, jets } = poolDayLevel().poolDay;
    for (const [x, z] of bubbles) expect(x > basin.x0 && x < basin.x1 + 1 && z > basin.z0 && z < basin.z1 + 1).toBe(true);
    const [far, low] = streamAt(JETS.STREAM.life);
    expect(Math.abs(low)).toBeLessThan(0.15); // ned i vannet når den lander
    for (const [x, z] of jets) expect(x + far).toBeLessThan(lower.x1 + 1);
    expect(jets.every(([x]) => x === lower.x0)).toBe(true);
    // Strålen kommer ut av tuten den veien tuten peker (ut og litt ned), og starter der tuten er.
    const [[px, py], [tx, ty]] = JETS.NECK.path.slice(-2);
    expect(Math.atan2(JETS.STREAM.vy, JETS.STREAM.vx)).toBeCloseTo(Math.atan2(ty - py, tx - px), 6);
    expect(JETS.STREAM.vy).toBeLessThan(0);
    expect(streamAt(0)[0]).toBeCloseTo(tx, 6);
    expect(far).toBeGreaterThan(0.6); // ut i bassenget, ikke rett ned ved kanten
    const lamps = poolLamps(lower);
    expect(lamps.length).toBeGreaterThan(12);
    for (const [x, z, nx, nz] of lamps) expect(Math.abs(nx) + Math.abs(nz)).toBe(1);
    // Ingen lampe i hakket der sklien går ut av det øvre bassenget (den sto midt i rennen).
    const [nx0, nz0] = basin.notch;
    const upper = poolLamps(basin);
    expect(upper.length).toBe(poolLamps({ ...basin, notch: null }).length - 1);
    for (const [x, z] of upper) expect(Math.floor(x - 0.5) === nx0 && Math.floor(z) === nz0).toBe(false);
  });
});
describe('taklyset i Pool Day', () => {
  it('omgivelseslyset følger lampene: det meste ligger i lampenes blinkegruppe, så hallen blir mørk når de slås av', async () => {
    const { createLightField, LAMP_AMBIENT_KEEP } = await import('../src/world/lighting.js');
    const level = poolDayLevel();
    const theme = getTheme(level.theme);
    const plain = { ...level, lampGroup: null };
    const at = [9.5, 0.01, 21.5, 0, 1, 0]; // gulvet sør i hallen, langt fra vinduene
    const a = createLightField(level, theme).sample(...at);
    const b = createLightField(plain, theme).sample(...at);
    const lum = (s) => s[0] + s[1] + s[2];
    expect(a[3]).toBeGreaterThan(0); // lampene (og omgivelseslyset) i gruppe 0
    expect(lum(a)).toBeLessThan(lum(b) * (LAMP_AMBIENT_KEEP + 0.05)); // med lampene av: bare resten
  });
});
describe('vannet over kanten i sklien', () => {
  it('synker jevnt fra vannflaten ned til en hinne, og endene følger samme flate', async () => {
    const { upperWaterData } = await import('../src/world/pool-day-parts.js');
    const { spillDepth, SPILL } = await import('../src/world/duck-loop.js');
    const level = poolDayLevel();
    const loop = loopFor(level);
    const { samples } = slidePath(level, level.slides[0]);
    const flat = upperWaterData(level.poolDay.basin, null);
    const data = upperWaterData(level.poolDay.basin, null, { samples, wet: loop.slideWet });
    const extra = data.vertexCount - flat.vertexCount;
    expect(extra).toBeGreaterThan(20);
    const heights = Array.from({ length: extra }, (_, i) => data.pos[i * 3 + 2]); // båndet kommer først
    expect(Math.abs(heights[0])).toBeLessThan(1e-6); // starter i vannflaten
    for (let i = 2; i < heights.length; i++) expect(heights[i]).toBeLessThanOrEqual(heights[i - 2] + 1e-9);
    expect(heights.at(-1)).toBeLessThan(-(loop.spillH0 - SPILL.FILM) + 0.05 - (samples[0].y - samples.find((p) => p.s >= loop.slideWet + SPILL.DROP + 0.2).y));
    // Ingen glipe: båndet begynner der det flate vannet i hakket slutter (vestkanten av hakket).
    const xs = [data.pos[0], data.pos[3]];
    for (const x of xs) expect(Math.abs(x - level.poolDay.basin.notch[0])).toBeLessThan(0.01); // raden står på tvers av rennen
    // Hjørnene ligger på innsiden av rennen (krenget og vinkelrett på fallet som skallet), ikke gjennom plasten; enden er en spiss.
    const { frameAt } = await import('../src/world/slides.js');
    const { SLIDE } = await import('../src/core/slides.js');
    const water = level.poolDay.basin.water;
    for (let i = 0; i < extra; i++) {
      const [x, z, y] = [data.pos[i * 3], -data.pos[i * 3 + 1], data.pos[i * 3 + 2] + water];
      const near = samples.reduce((a, p) => (Math.hypot(p.x - x, p.z - z) < Math.hypot(a.x - x, a.z - z) ? p : a));
      const { centre } = frameAt(near);
      expect(Math.hypot(centre[0] - x, centre[1] - y, centre[2] - z)).toBeLessThan(SLIDE.RADIUS + 0.02);
    }
    expect(Math.hypot(data.pos[(extra - 2) * 3] - data.pos[(extra - 1) * 3], data.pos[(extra - 2) * 3 + 1] - data.pos[(extra - 1) * 3 + 1])).toBeLessThan(1e-6);
    expect(spillDepth(-0.5, 0.3)).toBe(0.3);
    expect(spillDepth(SPILL.DROP, 0.3)).toBeCloseTo(SPILL.FILM);
  });
});
describe('lekebåten', () => {
  it('kjører dit baugen peker, svinger med roret, og flyter med de andre når ingen styrer', () => {
    const level = poolDayLevel();
    const loop = loopFor(level, 6);
    const boat = loop.launchBoat('lower', 9.5, 12.5, Math.PI); // baugen mot nord (−z)
    expect(loop.all).toContain(boat);
    loop.helm = { throttle: 1, steer: 0 };
    for (let f = 0; f < 120; f++) loop.update(1 / 60);
    expect(boat.z).toBeLessThan(12.5 - 1); // nordover
    expect(Math.abs(boat.x - 9.5)).toBeLessThan(0.3);
    const yaw = boat.yaw;
    loop.helm = { throttle: 1, steer: -1 }; // D: til høyre
    for (let f = 0; f < 30; f++) loop.update(1 / 60);
    expect(boat.yaw).toBeLessThan(yaw);
    loop.helm = null;
    for (let f = 0; f < 600; f++) loop.update(1 / 60);
    expect(['lower', 'belt', 'drop', 'upper', 'slide']).toContain(boat.state);
  });

  it('driver med bølgene uten at farten hoper seg opp, også med roret', () => {
    const level = poolDayLevel();
    const loop = loopFor(level, 8);
    const boat = loop.launchBoat('lower', 9.5, 8, Math.PI / 2); // på tvers av bølgene
    loop.drift = [0, 0.07]; // som Big (0,32 m × SWELL.DRIFT)
    loop.helm = { throttle: 0, steer: 0 };
    let fastest = 0;
    for (let f = 0; f < 60 * 10; f++) {
      loop.update(1 / 60);
      fastest = Math.max(fastest, Math.hypot(boat.vx, boat.vz));
    }
    expect(fastest).toBeLessThan(0.1); // omtrent bølgenes egen fart
    expect(boat.z).toBeGreaterThan(8.3); // men den driver
  });
  it('tas av sklien når man kjører den inn i munningen, og havner i det store bassenget', () => {
    const level = poolDayLevel();
    const loop = loopFor(level, 7);
    const [mx, mz] = level.poolDay.mouth;
    const boat = loop.launchBoat('upper', mx + 1.2, mz, -Math.PI / 2); // baugen mot vest, rett mot munningen
    loop.helm = { throttle: 1, steer: 0 };
    const seen = new Set();
    for (let f = 0; f < 60 * 20 && boat.state !== 'lower'; f++) {
      loop.update(1 / 60);
      seen.add(boat.state);
    }
    expect([...seen]).toEqual(expect.arrayContaining(['slide', 'drop']));
    expect(boat.state).toBe('lower');
  });
});