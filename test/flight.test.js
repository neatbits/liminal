// Flyturen i Noclip 39 (gen/flight.js) og mikroflyet (world/microlight.js, world/flight-space.js, world/flight-city.js): nivået, at man
// ikke kommer over til fots, og at en enkel autopilot kommer seg fra balkongen, rundt tårnet, ut over byen og inn på landingsbalkongen –
// og at det går galt mot tårnet, nede i gatene og med en for hard landing.
import { describe, expect, it } from 'vitest';
import { makeZone, SEAM } from '../src/gen/zones.js';
import { FLIGHT } from '../src/gen/flight.js';
import { SEAM_KINDS } from '../src/gen/seam-kinds.js';
import { walkReach } from '../src/gen/zone-paths.js';
import { MICROLIGHT, newPlane, flyPlane, toWorld } from '../src/world/microlight.js';
import { flightSpace, cameraReach } from '../src/world/flight-space.js';
import { cityHit } from '../src/world/flight-city.js';

const zone = makeZone({ index: FLIGHT.DEPTH - 1, letter: FLIGHT.DEPTH - 1 });
const { level } = zone;
const space = flightSpace(level);

/** Punktet `ahead` m lenger fram langs ruten [[x, z, høyde], …] enn der flyet er nærmest ruten (fra stykke k og utover). */
function carrot(route, k, p, ahead) {
  let best = { d: Infinity };
  for (let i = k; i < route.length - 1; i++) {
    const [a, b] = [route[i], route[i + 1]];
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const len = Math.hypot(dx, dz);
    const u = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (len * len)));
    const d = Math.hypot(a[0] + dx * u - p.x, a[1] + dz * u - p.z);
    if (d < best.d - 0.01) best = { d, i, s: u * len };
  }
  let { i, s } = best;
  s += ahead;
  for (; i < route.length - 1; i++) {
    const [a, b] = [route[i], route[i + 1]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (s <= len) return { k: best.i, at: [0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * (s / len)) };
    s -= len;
  }
  return { k: best.i, at: route[route.length - 1] };
}

/** Autopiloten: følger ruten [x, z, høyde] (sikter et stykke fram langs den), i farten `cruise`; til slutt ned på taket og bremse. */
function fly(route, { cruise = 9, maxT = 90 } = {}) {
  const p = newPlane(level.flight.plane, FLIGHT.FLOOR);
  const track = [];
  const path = [[p.x, p.z, FLIGHT.FLOOR], ...route];
  let k = 0, out = null, touched = false;
  for (let t = 0; t < maxT; t += 1 / 60) {
    const aim = carrot(path, k, p, 9);
    k = aim.k;
    const [tx, tz, ty] = aim.at;
    const dist = Math.hypot(tx - p.x, tz - p.z);
    const last = k >= path.length - 3;
    const want = touched ? 0 : last ? 7 : cruise;
    const ctl = {
      throttle: touched ? -1 : Math.sign(want - p.v),
      aimYaw: Math.atan2(-(tx - p.x), -(tz - p.z)),
      aimPitch: p.ground && !touched ? 0.3 : Math.max(-0.2, Math.min(0.4, Math.atan2(ty - (p.y - MICROLIGHT.WHEEL), Math.max(6, dist)) * 1.6)),
    };
    out = flyPlane(p, ctl, 1 / 60, space);
    if (out?.touchdown) touched = true;
    if (Math.round(t * 60) % 60 === 0) track.push([+t.toFixed(1), +p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1), +p.v.toFixed(1)]);
    if (out?.crash) return { p, crash: out.crash, track, t };
    if (touched && p.v < 0.05) return { p, landed: true, track, t };
  }
  return { p, track };
}

describe('flyturen i Noclip 39', () => {
  it('nivået: salene i høyde med gangene, flyet i den vestre salen, og ingen vei over til fots', () => {
    expect(level.scene).toBe('flight');
    expect(level.flight).toBeTruthy();
    const [z0, z1] = FLIGHT.BAND;
    const inRows = SEAM_KINDS[zone.seams.inn]?.rows ?? SEAM.ROWS;
    const outRows = SEAM_KINDS[zone.seams.out]?.rows ?? SEAM.ROWS;
    expect(zone.entry).toBeGreaterThanOrEqual(z0);
    expect(zone.exit + outRows - 1).toBeLessThanOrEqual(z1);
    expect(level.floors[35 * level.w + 20]).toBe(FLIGHT.FLOOR * 10);
    expect(level.floors[30 * level.w + FLIGHT.EAST[0] + 4]).toBe(FLIGHT.FLOOR * 10);
    expect(level.floors[35 * level.w + 60]).toBe(0); // lufta
    const reach = walkReach(level, 1.5, zone.entry + Math.floor((inRows - 1) / 2) + 0.5, undefined, false);
    const { x, z } = level.flight.plane;
    expect(reach[Math.floor(z) * level.w + Math.floor(x)], 'til flyet').toBeTruthy();
    expect(reach[(zone.exit + Math.floor((outRows - 1) / 2)) * level.w + level.w - 2], 'over til fots').toBeFalsy();
    const fromLanding = walkReach(level, (FLIGHT.RUNWAY[0] + FLIGHT.RUNWAY[2] + 1) / 2, FLIGHT.RUNWAY[1] + 6.5);
    const flown = walkReach(level, 1.5, zone.entry + Math.floor((inRows - 1) / 2) + 0.5);
    expect(flown[(zone.exit + Math.floor((outRows - 1) / 2)) * level.w + level.w - 2], 'med flyet').toBeTruthy();
    expect(fromLanding[(zone.exit + Math.floor((outRows - 1) / 2)) * level.w + level.w - 2], 'fra landingstaket ut').toBeTruthy();
  });

  it('flyet står fritt i salen, og et punkt på flyet roteres som i three.js (YXZ)', () => {
    const p = newPlane(level.flight.plane, FLIGHT.FLOOR);
    expect(space.ground(p.x, p.z, p.y).y).toBeCloseTo(FLIGHT.FLOOR);
    expect(flyPlane(p, { throttle: 0, aimYaw: p.yaw, aimPitch: 0 }, 1 / 60, space)).toBeNull();
    const q = { x: 0, y: 0, z: 0, yaw: -Math.PI / 2, pitch: 0.3, roll: 0.4 };
    const nose = toWorld(q, [0, 0, -1]);
    expect(nose[0]).toBeCloseTo(Math.cos(0.3)); // mot øst, og opp
    expect(nose[1]).toBeCloseTo(Math.sin(0.3));
    expect(toWorld(q, [-1, 0, 0])[1]).toBeLessThan(0); // krenger mot venstre: venstre vinge ned
  });

  it('autopiloten følger de røde lysene: sørover langs muren, gjennom gapet, ned glidebanen og inn på rullebanen (et par minutter)', () => {
    const r = fly(level.flight.route, { cruise: 11, maxT: 240 });
    expect(r.crash, JSON.stringify(r.track)).toBeUndefined();
    expect(r.landed, JSON.stringify(r.track)).toBe(true);
    const [x0, , x1] = FLIGHT.RUNWAY;
    expect(r.p.x).toBeGreaterThan(x0);
    expect(r.p.x).toBeLessThan(x1 + 1);
    expect(r.p.z).toBeGreaterThan(FLIGHT.EAST[1]);
    expect(r.p.y - MICROLIGHT.WHEEL).toBeCloseTo(FLIGHT.FLOOR, 1);
    expect(r.t, 'flytiden (s)').toBeGreaterThan(70);
  });

  it('muren står tvers over byen med sprekker for smale for vingene – bare gapet slipper flyet gjennom', () => {
    const [rx0, rx1, g0, g1] = FLIGHT.RIDGE;
    const x = (rx0 + rx1) / 2;
    let open = 0;
    let widest = 0;
    for (let z = -400; z <= 560; z += 0.5) {
      const free = [6, 12, 20].every((y) => !space.solid(x, y, z));
      open = free ? open + 0.5 : 0;
      widest = Math.max(widest, z < g0 || z > g1 ? open : 0);
      if (z > g0 + 2 && z < g1 - 2) expect(free, `gapet ${z}`).toBe(true);
    }
    expect(widest, 'den bredeste sprekken (m)').toBeLessThan(4);
  });

  it('byen står aldri inne i salene, på balkongen eller rullebanen, og flyet ruller fra rullebanen inn i den østre salen', () => {
    for (let z = 0; z < level.h; z++) {
      for (let x = SEAM.S; x < level.w - SEAM.S; x++) { // gangene i endene er kledd inn (og massive for flyet)
        if (level.tiles[z * level.w + x] !== 1 || level.floors[z * level.w + x] !== FLIGHT.FLOOR * 10) continue;
        expect(cityHit(space.city, x + 0.5, FLIGHT.FLOOR + 1, z + 0.5), `${x},${z}`).toBe(false);
      }
    }
    const cx = (FLIGHT.RUNWAY[0] + FLIGHT.RUNWAY[2] + 1) / 2;
    const p = { ...newPlane({ x: cx, z: FLIGHT.RUNWAY[1] + 12, yaw: 0 }, FLIGHT.FLOOR), v: 10 };
    let out = null;
    for (let k = 0; k < 600 && !out?.crash; k++) out = flyPlane(p, { throttle: 0, aimYaw: 0, aimPitch: 0 }, 1 / 60, space);
    expect(out?.crash).toBeUndefined();
    expect(p.z).toBeLessThan(FLIGHT.EAST[3]);
  });

  it('det går galt: rett i muren, ned i gatene, på et tak i byen og for sakte ned på gulvet', () => {
    const air = (x, z, yaw, y) => ({ ...newPlane({ x, z, yaw }, 0), ground: false, y, v: 11 });
    const until = (p, ctl, n = 900) => {
      let out = null;
      for (let k = 0; k < n && !out?.crash; k++) out = flyPlane(p, { aimYaw: p.yaw, ...ctl }, 1 / 60, space);
      return out?.crash;
    };
    expect(until(air(46, 200, -Math.PI / 2, 12), { aimPitch: 0, throttle: 1 }), 'muren').toBe('hit');
    expect(until(air(46, 200, Math.PI, 12), { aimPitch: -0.5 }), 'gatene').toMatch(/hit|hard/);
    const roof = { ...newPlane({ x: 0, z: 0, yaw: 0 }, 0), ground: false, v: 8, pitch: -0.05 };
    // Et tak der det er klart foran flyet (tingene på takene står ellers i veien: world/flight-city-roofs.js).
    const clear = (b, x, z) => [0, -2, -4, -6, -8, -10, -12, -14].every((dz) => [-4, 0, 4].every((dx) => [0.5, 2.5].every((dy) => !cityHit(space.city, x + dx, b[4] + dy, z + dz))));
    let spot = null;
    for (const b of space.city.boxes) {
      if (spot || b[6] !== 0 || b[4] < -30 || b[3] - b[0] < 16 || b[5] - b[2] < 16 || Math.abs(b[0]) > 400 || Math.abs(b[2]) > 400) continue;
      for (let x = b[0] + 5; x < b[3] - 5 && !spot; x += 1) for (let z = b[5] - 2; z > b[2] + 15 && !spot; z -= 1) if (clear(b, x, z)) spot = [x, z, b[4]];
    }
    Object.assign(roof, { x: spot[0], z: spot[1], y: spot[2] + MICROLIGHT.WHEEL + 0.5 });
    let hit = null;
    for (let k = 0; k < 240 && !hit; k++) hit = flyPlane(roof, { throttle: 0, aimYaw: 0, aimPitch: -0.05 }, 1 / 60, space);
    expect(hit?.crash, 'et tak i byen').toBe('hard');
    // For sakte over gulvet i salen: vingen bærer ikke, og flyet synker for fort.
    const p = { ...newPlane(level.flight.plane, FLIGHT.FLOOR), ground: false, y: FLIGHT.FLOOR + MICROLIGHT.WHEEL + 1, v: 0.5 };
    let out = null;
    for (let k = 0; k < 120 && !out; k++) out = flyPlane(p, { throttle: 0, aimYaw: p.yaw, aimPitch: 0 }, 1 / 60, space);
    expect(out?.crash).toBe('hard');
  });
});

describe('tredjepersonskameraet bak flyet (cameraReach)', () => {
  it('stopper før veggen i salen og står aldri inne i noe, rundt hele flyet der det står', () => {
    const p = newPlane(level.flight.plane, FLIGHT.FLOOR);
    const from = [p.x, p.y + 1.6, p.z];
    for (let a = 0; a < 24; a++) {
      for (const pitch of [-0.5, -0.12, 0.3]) {
        const yaw = (a / 24) * Math.PI * 2;
        const dir = [Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
        const d = cameraReach(space, from, dir, 9);
        for (let s = 0; s <= d; s += 0.05) expect(space.solid(...from.map((v, i) => v + dir[i] * s)), `${a} ${pitch} ${s}`).toBe(false);
      }
    }
    // Bak flyet (nesen mot sør) står den nordre veggen i salen nærmere enn 9 m: kameraet trekkes inn.
    const back = cameraReach(space, from, [0, Math.sin(0.12), -Math.cos(0.12)], 9);
    expect(back).toBeLessThan(9);
    expect(back).toBeGreaterThan(1);
  });

  it('ute i lufta er det plass til hele avstanden', () => {
    expect(cameraReach(space, [46, 30, 200], [0, 0.2, 0.98], 9)).toBe(9);
  });

  it('ingen usynlige korridorvegger utenfor kartet vest eller øst for salene', () => {
    const [west, east] = level.flight.halls;
    const wz = (west[1] + west[3]) / 2;
    const ez = (east[1] + east[3]) / 2;
    for (const x of [-4, -20, -100, -400]) {
      expect(space.solid(x, 5, wz), `vest (${x}, ${wz})`).toBe(cityHit(space.city, x, 5, wz));
    }
    for (const x of [level.w + 4, level.w + 20, level.w + 100, level.w + 400]) {
      expect(space.solid(x, 5, ez), `øst (${x}, ${ez})`).toBe(cityHit(space.city, x, 5, ez));
    }
  });
});

describe('taket ved den vestre salen og takene i byen', () => {
  /** Setter seg ned fra litt over (x, z) i høyden top, nesen mot nord og lav fart; gir det som skjedde. */
  const glide = (x, z, top) => {
    const p = { ...newPlane({ x, z, yaw: 0 }, 0), ground: false, y: top + MICROLIGHT.WHEEL + 1.2, v: 7, throttle: 0.1 };
    let out = null;
    for (let k = 0; k < 600 && !out?.crash && !p.ground; k++) out = flyPlane(p, { aimYaw: 0, aimPitch: -0.3, throttle: -1 }, 1 / 60, space);
    return { out, p };
  };

  it('man kan lande på taket ved salen og gå ut der, men ikke komme dit til fots', () => {
    const [x0, z0, x1, z1] = FLIGHT.ROOFTOP;
    const { out, p } = glide((x0 + x1 + 1) / 2 + 3, z1 - 16, FLIGHT.FLOOR);
    expect(out?.crash).toBeUndefined();
    expect(p.ground).toBe(true);
    expect(level.tiles[Math.floor(p.z) * level.w + Math.floor(p.x)]).toBe(1);
    const onFoot = walkReach(level, 1.5, zone.entry + 0.5, undefined, false);
    expect(onFoot[(z0 + 10) * level.w + x0 + 1], 'til fots').toBeFalsy();
  });

  it('takene med en malt ring ute i byen er landingsplasser; et vanlig tak er det ikke', () => {
    expect(space.city.pads.length).toBeGreaterThanOrEqual(4);
    for (const [x0, z0, x1, z1, top] of space.city.pads) {
      const { out, p } = glide((x0 + x1) / 2, z1 - 3, top);
      expect(out?.crash, `${x0}, ${z0}`).toBeUndefined();
      expect(p.ground).toBe(true);
      expect(p.y - MICROLIGHT.WHEEL).toBeCloseTo(top, 3);
    }
  });
});
