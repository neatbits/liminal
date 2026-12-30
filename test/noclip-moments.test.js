// De 15 taktile interaksjonene i Noclip (gen/noclip-moments.js og view3d/noclip-moments.js):
// alle 15 nivåene bygger rent med gyldige gjenstander som passer i rommet, riktig moment-merking,
// dører og kjøretøysperrer (3, 23, 25, 39, 62, 78, 91), runtime-tilstand og full fremkommelighet for noclip-bot.
import { describe, expect, it } from 'vitest';
import { NOCLIP_MOMENTS, MOMENT_DEPTHS, MOMENT_DOOR_LEVELS } from '../src/gen/noclip-moments.js';
import { makeZone } from '../src/gen/zones.js';
import { cloneLevel } from '../src/core/level.js';
import { DOOR, doorInfo, closedLeafBox } from '../src/core/doors.js';
import { objectFits } from '../src/core/objects.js';
import { beltPoint } from '../src/world/vista-motion.js';
import { NoclipMoments } from '../src/view3d/noclip-moments.js';
import { runLevel } from './noclip-bot.js';

function fakeEnv(depth, level) {
  if (!globalThis.window) globalThis.window = {};
  if (!globalThis.document) {
    globalThis.document = {
      createElement: () => ({ width: 0, height: 0, getContext: () => ({ fillStyle: '', fillRect() {} }) }),
    };
  }
  const flashes = [];
  const beltRates = [];
  const doorsSet = [];
  const added = [];
  const walker = { x: 0, z: 0 };
  const walkLevel = cloneLevel(level);
  const world = {
    group: { add(m) { added.push(m); }, remove() {} },
    objects: { setBeltRate(r) { beltRates.push(r); }, items: [] },
    doors: { set(i, state) { doorsSet.push([i, state]); } },
    flight: { plane: { running: false } },
    nightK: 0,
    setNight(k) { this.nightK = k; },
  };
  const noclip = {
    run: true,
    zones: { active: true, zone: { level, world } },
    ex: { depth, v: { walk: { walker, level: walkLevel, sound: false, paused: false }, hud: { flash(t) { flashes.push(t); } } } },
    _live() { return {}; },
  };
  return { noclip, walker, walkLevel, world, flashes, beltRates, doorsSet, added };
}

describe('15 taktile Noclip-interaksjoner', () => {
  it('alle 18 nivåene plasserer og merker gjenstandene sine rent, med gyldig objectFits', { timeout: 60000 }, () => {
    expect(MOMENT_DEPTHS).toEqual([3, 4, 16, 23, 25, 28, 34, 38, 39, 48, 49, 50, 53, 59, 62, 66, 78, 83, 91]);
    for (const depth of MOMENT_DEPTHS) {
      const { level } = makeZone({ index: depth - 1, letter: depth - 1 });
      const spec = NOCLIP_MOMENTS[depth];
      const tagged = level.objects.filter((o) => o.moment?.depth === depth);
      expect(tagged.length, `nivå ${depth} mangler interaktive gjenstander`).toBeGreaterThan(0);
      for (const role of Object.keys(spec.roles)) {
        expect(tagged.some((o) => o.moment.role === role), `nivå ${depth} mangler rolle "${role}"`).toBe(true);
      }
      if (MOMENT_DOOR_LEVELS.has(depth)) {
        expect(level.momentDoor, `nivå ${depth} mangler utgangsdør`).toBeTypeOf('number');
      }
      for (const o of level.objects) {
        if (!o.shiftHidden && o.seam !== -1) expect(objectFits(level, o), `nivå ${depth}: ${o.id} passer ikke`).toBe(true);
      }
    }
  });

  it('kjøretøysperrer (3, 39, 78, 91) blokkerer avgang til oppgaven er gjort', () => {
    for (const depth of [3, 39, 78, 91]) {
      const { level } = makeZone({ index: depth - 1, letter: depth - 1 });
      const env = fakeEnv(depth, level);
      const m = new NoclipMoments(env.noclip);
      expect(m.checkRide(depth).ok, `nivå ${depth} skal sperre før handling`).toBe(false);
      const trigger = level.objects.find((o) => o.moment?.depth === depth && o.moment.role !== 'gate');
      env.walker.x = trigger.x;
      env.walker.z = trigger.z;
      expect(m.use()).toBe(true);
      if (depth === 3 || depth === 91) {
        // Steg 1: billetten skrives ut og kommer ut av luken; ikke gyldig før spilleren plukker den opp med E.
        const ticket = env.added.find((x) => x.name === 'momentTicket');
        expect(ticket).toBeTruthy();
        expect(m.checkRide(depth).ok, `nivå ${depth} skal vente til billetten er plukket opp`).toBe(false);
        m.update(1.5);
        expect(m.prompt()).toMatch(/take the/i);
        expect(m.use()).toBe(true); // Steg 2: E plukker opp billetten (den forsvinner).
        expect(ticket.parent).toBeNull();
      }
      expect(m.checkRide(depth).ok, `nivå ${depth} skal åpne etter handling`).toBe(true);
      if (depth === 39) expect(env.world.flight.plane.running).toBe(true);
    }
  });

  it('to-stegs låsing (25) krever boardingkort før skanneren åpner døra, og baklengs/stopp/start (66) sykler samlebånd', () => {
    const z25 = makeZone({ index: 24, letter: 24 });
    const e25 = fakeEnv(25, z25.level);
    const m25 = new NoclipMoments(e25.noclip);
    const passObj = z25.level.objects.find((o) => o.moment?.role === 'pass');
    const scanObj = z25.level.objects.find((o) => o.moment?.role === 'scan');
    expect(m25.doorLock(z25.level.momentDoor)).toBeTruthy();
    // Skanne før boardingkort skal ikke åpne døra.
    e25.walker.x = scanObj.x; e25.walker.z = scanObj.z;
    expect(m25.use()).toBe(true);
    expect(m25.doorLock(z25.level.momentDoor)).toBeTruthy();
    // Skriv ut boardingkort, vent til det er ute, plukk opp med E, så skann → døra åpner.
    e25.walker.x = passObj.x; e25.walker.z = passObj.z;
    expect(m25.use()).toBe(true);
    m25.update(1.5);
    expect(m25.use()).toBe(true);
    e25.walker.x = scanObj.x; e25.walker.z = scanObj.z;
    expect(m25.use()).toBe(true);
    expect(m25.doorLock(z25.level.momentDoor)).toBeNull();
    expect(e25.doorsSet.length).toBe(1);
    const d25 = z25.level.momentDoor;
    const [dx25, dz25] = [d25 % z25.level.w, Math.floor(d25 / z25.level.w)];
    expect(doorInfo(e25.walkLevel, dx25, dz25)?.state).toBe(DOOR.OPEN);
    expect(closedLeafBox(doorInfo(e25.walkLevel, dx25, dz25))).toBeNull();
    expect(doorInfo(z25.level, dx25, dz25)?.state).toBe(DOOR.OPEN);

    // Nivå 59: lampen i det lille huset slår dag over til natt utenfor (og tilbake).
    const z59 = makeZone({ index: 58, letter: 58 });
    const e59 = fakeEnv(59, z59.level);
    const m59 = new NoclipMoments(e59.noclip);
    const lamp59 = z59.level.objects.find((o) => o.moment?.depth === 59);
    e59.walker.x = lamp59.x; e59.walker.z = lamp59.z;
    expect(m59.prompt()).toMatch(/switch off the lamp/i);
    expect(m59.use()).toBe(true);
    m59.update(2.5);
    expect(e59.world.nightK).toBeCloseTo(1, 5);
    expect(m59.prompt()).toMatch(/switch on the lamp/i);
    expect(m59.use()).toBe(true);
    m59.update(2.5);
    expect(e59.world.nightK).toBeCloseTo(0, 5);

    // Nivå 66: samlebånd sykler -1 → 0 → 1.
    const z66 = makeZone({ index: 65, letter: 65 });
    const e66 = fakeEnv(66, z66.level);
    const m66 = new NoclipMoments(e66.noclip);
    const sw = z66.level.objects.find((o) => o.moment?.depth === 66);
    e66.walker.x = sw.x; e66.walker.z = sw.z;
    m66.use(); m66.use(); m66.use();
    expect(e66.beltRates).toEqual([-1, 0, 1]);
  });

  it('samlebåndene på nivå 66 støtter både forover, stopp og baklengs bevegelse uten hopp', () => {
    const line = { x0: 10, z0: 4, x1: 0, z1: 4, speed: 0.5, phase: 2 };
    expect(beltPoint(line, 0)[0]).toBeCloseTo(8, 6);
    expect(beltPoint(line, 4)[0]).toBeCloseTo(6, 6);
    expect(beltPoint(line, -2)[0]).toBeCloseTo(9, 6);
    expect(beltPoint(line, -6)[0]).toBeCloseTo(1, 6);
  });

  it('roboten (noclip-bot) kommer seg fortsatt helt gjennom nøkkelnivåene (3, 23, 25, 28, 48, 62, 66, 91)', { timeout: 60000 }, () => {
    for (const depth of [3, 23, 25, 28, 48, 62, 66, 91]) {
      expect(runLevel(depth - 1), `nivå ${depth}`).toMatchObject({ depth, ok: true, fails: [] });
    }
  });
});
