// Arbeid i steg (world/steps.js) og naboområdet i Noclip som settes sammen litt per bilde (view3d/zone-world.js).
import { describe, expect, it, vi } from 'vitest';
import { finish, StepJob } from '../src/world/steps.js';
import { inBudget } from '../src/world/frame-budget.js';

const remote = vi.hoisted(() => ({ asked: [], onAsk: null }));
vi.mock('../src/world/city-remote.js', () => ({
  cityKey: (spec) => JSON.stringify(spec),
  cityRemote: async (spec) => {
    remote.asked.push(spec);
    const made = { key: JSON.stringify(spec), spec };
    await null;
    remote.onAsk?.(remote.asked.length);
    return made;
  },
}));
vi.mock('../src/view3d/zone-city.js', () => ({ zoneCity: (list, i) => ({ near: list[i].near }) }));
vi.mock('../src/world/texture-warm.js', () => ({ warmTextures: async () => {} }));
vi.mock('../src/world/model-warm.js', () => ({ warmLevelModels: () => {} }));
vi.mock('../src/world/city-rooms-tex.js', () => ({ cityRoomTexture: () => null }));
const built = vi.hoisted(() => []);
vi.mock('../src/world/build.js', () => ({
  worldSteps: function* (level, options) {
    for (let k = 0; k < 5; k++) yield;
    const world = { level, options, disposed: 0, cities: [], group: { position: { set() {} } }, setGrime() {}, setBoost() {}, setPower() {}, setOutdoorView() {},
      setCityAround(spec, made) { this.cities.push([spec, made.key]); }, dispose() { this.disposed++; } };
    built.push(world);
    return world;
  },
}));

const { prepareZone, zoneWorld } = await import('../src/view3d/zone-world.js');
const viewer = { settings: {}, walk: {} };
const zone = (extra = {}) => ({ level: { w: 10, h: 10 }, offset: [0, 0], y: 0, near: 1, world: null, prebuilt: { meshes: {} }, ...extra });
const reset = () => { remote.asked.length = built.length = 0; remote.onAsk = null; };

describe('arbeid i steg', () => {
  function* count(log, n) {
    for (let k = 0; k < n; k++) { log.push(k); yield; }
    return 'ferdig';
  }

  it('gir det samme samlet, delt opp og avbrutt halvveis, og gjør hvert steg én gang', async () => {
    expect(finish(count([], 4))).toBe('ferdig');
    const log = [];
    const job = new StepJob(count(log, 4));
    job.step();
    const spreading = job.spread();
    expect(job.now()).toBe('ferdig');
    await spreading;
    expect(job.value).toBe('ferdig');
    expect(log).toEqual([0, 1, 2, 3]);
  });

  it('går foran det som venter, og en feil stopper ikke køen', async () => {
    const log = [];
    const waiting = inBudget(() => (log.push('gjenstand'), true));
    const bad = new StepJob((function* () { log.push('feil'); yield; throw new Error('nei'); })());
    await expect(bad.spread()).rejects.toThrow('nei');
    await waiting;
    expect(log).toEqual(['feil', 'gjenstand']);
  });
});

describe('naboområdet i Noclip', () => {
  it('bruker byen fra bakgrunnen også når en nabo kommer til imens', async () => {
    reset();
    const list = [zone()];
    remote.onAsk = (n) => { if (n === 1) list[0].near = 2; };
    await prepareZone(viewer, list, 0);
    expect(remote.asked).toEqual([{ near: 1 }, { near: 2 }]);
    const world = zoneWorld(viewer, list, 0);
    expect(built).toHaveLength(1);
    expect(world.options.cityMade.key).toBe('{"near":2}');
    expect(world.options.prebuilt).toBeTruthy();
    expect(list[0].job).toBeNull();
  });

  it('gjøres ferdig med en gang ved skjøten, uten å bygges to ganger', async () => {
    reset();
    const list = [zone()];
    const ready = prepareZone(viewer, list, 0);
    while (!list[0].job) await null;
    list[0].world = zoneWorld(viewer, list, 0);
    await ready;
    expect(built).toHaveLength(1);
    expect(list[0].world.disposed).toBe(0);
  });

  it('får byen på nytt når naboen kom mens verdenen ble satt sammen', async () => {
    reset();
    const list = [zone()];
    await prepareZone(viewer, list, 0);
    list[0].near = 2;
    const world = (list[0].world = zoneWorld(viewer, list, 0));
    await new Promise((r) => setTimeout(r, 5));
    expect(world.cities).toEqual([[{ near: 2 }, '{"near":2}']]);
  });

  it('kastes når man har gått videre før det ble ferdig', async () => {
    reset();
    const list = [zone()];
    let alive = true;
    const ready = prepareZone(viewer, list, 0, () => alive);
    while (!list[0].job) await null;
    alive = false;
    await ready;
    expect(built[0].disposed).toBe(1);
    expect(list[0].job).toBeNull();
  });
});
