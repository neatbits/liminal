import { describe, it, expect } from 'vitest';
import { makeZone } from '../src/gen/zones.js';
import { METRO, carriedMetro } from '../src/gen/city-metro.js';
import { isCityLevel } from '../src/gen/city-levels.js';
import { RIDE, ridePlan, rideAt, inCar, fence, onCarFloor, shake } from '../src/world/metro-route.js';
import { leafOf } from '../src/world/object-slides.js';
import { objectPose } from '../src/core/object-pose.js';
import { walkReach } from '../src/gen/zone-paths.js';
import { OBJECTS } from '../src/core/objects.js';
import { railSides } from '../src/core/railings.js';
import { floorAt, ceilingAt } from '../src/core/heights.js';
import { skyCell } from '../src/core/sky-cells.js';
import { moveCircle } from '../src/world/collision.js';

const zone = makeZone({ index: 2 });
const level = zone.level;
const spec = level.metro;

describe('T-banen inn til byen (Noclip 3)', () => {
  it('er nivå 3, og vogna står ved perrongen under bakken med gulvet i perronghøyde', () => {
    expect(isCityLevel(3)).toBe(true);
    expect(level.scene).toBe('city-metro');
    const car = level.objects.find((o) => o.metro === 'car');
    expect(car.id).toBe('metrocar');
    expect(OBJECTS.metrocar.file).toBe('subway_movable_train');
    expect(OBJECTS.metrocar.size[0] / 2).toBeGreaterThan(spec.half[0]); // innvendig er kortere enn utvendig
    expect(OBJECTS.metrocar.size[2] / 2).toBeCloseTo(METRO.OUTSIDE[1], 2);
    expect(OBJECTS.metrocar.size[1] - METRO.CAR_FLOOR).toBeGreaterThan(2.15); // man står oppreist inne
    const pose = objectPose(level, car);
    expect(pose.y + METRO.CAR_FLOOR).toBeCloseTo(spec.y, 2); // gulvet inne i perronghøyde
    expect(pose.y).toBeGreaterThan(floorAt(level, Math.floor(spec.docks[0]), Math.floor(spec.z))); // hjulene over sporet
    expect(level.objects.filter((o) => o.metro === 'streak')).toHaveLength(6);
    // Vogna rekker ikke opp i taket, og gulvet i den er i høyde med perrongen.
    const [cx, cz] = [Math.floor(spec.docks[0]), Math.floor(spec.z)];
    expect(floorAt(level, cx, cz) + OBJECTS.metrocar.size[1]).toBeLessThan(ceilingAt(level, cx, cz));
    expect(floorAt(level, cx, METRO.PLATFORM[1])).toBeCloseTo(spec.y);
  });

  it('under bakken ser man ikke himmelen; ute står perrongen under åpen himmel', () => {
    for (let x = METRO.WEST[0] + 1; x < METRO.TUNNEL_OUT[1]; x++) {
      for (let z = METRO.WEST[1] + 1; z < METRO.WEST[3]; z++) if (x <= METRO.WEST[2] || (z >= METRO.LANE[0] && z <= METRO.LANE[1])) {
        const i = z * level.w + x;
        if (level.tiles[i] === 1 && !level.below[i]) expect(skyCell(level, i), `${x},${z}`).toBe(false);
      }
    }
    expect(skyCell(level, METRO.OUT_PLATFORM[0] * level.w + METRO.OUT[0] + 5)).toBe(true);
  });

  it('perrongkantene har ikke vern (man går inn i vogna), og til fots kommer man ikke over', () => {
    const edge = METRO.PLATFORM[1];
    for (const x of [METRO.WEST[0] + 5, METRO.OUT[0] + 5]) expect(railSides(level, x, edge).some((s) => s.dz === 1)).toBe(false);
    const from = [METRO.WEST[0] + 1.5, zone.entry + 1.5];
    const goal = (zone.exit + 1) * level.w + level.w - 2;
    expect(walkReach(level, ...from, undefined, false)[goal]).toBeFalsy();
    expect(walkReach(carriedMetro(level), ...from, undefined, false)[goal]).toBeTruthy();
  });

  it('turen: ut fra stasjonen, lenge i mørket, og inn på den andre', () => {
    const plan = ridePlan(spec, 0);
    expect(rideAt(spec, plan, 0)).toMatchObject({ x: spec.docks[0], phase: 'out' });
    const dark = rideAt(spec, plan, plan.out.T + RIDE.TUNNEL / 2);
    expect(dark).toMatchObject({ x: spec.dark[0], speed: 0, phase: 'tunnel' });
    expect(dark.flow).toBeGreaterThan(RIDE.V * 0.8); // lysene går forbi som om den kjørte
    expect(rideAt(spec, plan, plan.out.T + RIDE.TUNNEL + 0.01).x).toBeCloseTo(spec.dark[1], 0); // hoppet i mørket
    expect(rideAt(spec, plan, plan.T + 1)).toMatchObject({ x: spec.docks[1], phase: 'done', speed: 0 });
    expect(plan.T).toBeGreaterThan(RIDE.TUNNEL + 8);
    // Jevnt: ingen sprang i x utenom hoppet, og farten aldri over V.
    let last = rideAt(spec, plan, 0);
    for (let t = 0.05; t < plan.T; t += 0.05) {
      const at = rideAt(spec, plan, t);
      if (at.phase === last.phase) expect(Math.abs(at.x - last.x)).toBeLessThan(RIDE.V * 0.05 + 1e-6);
      expect(at.speed).toBeLessThanOrEqual(RIDE.V + 1e-6);
      last = at;
    }
    const back = ridePlan(spec, 1);
    expect(rideAt(spec, back, back.T + 1).x).toBe(spec.docks[0]);
  });

  it('tunnelene er like der vogna hopper: bare spor mellom to vegger, og ingen lampe nær', () => {
    for (const x of spec.dark) {
      for (let dx = -METRO.OUTSIDE[0]; dx <= METRO.OUTSIDE[0]; dx++) {
        const cx = Math.floor(x + dx);
        if (cx < METRO.TUNNEL_IN[0] || (cx > METRO.TUNNEL_IN[1] && cx < METRO.TUNNEL_OUT[0]) || cx > METRO.TUNNEL_OUT[1]) continue;
        expect(level.tiles[(METRO.LANE[0] - 1) * level.w + cx]).toBe(0);
        expect(level.tiles[(METRO.LANE[1] + 1) * level.w + cx]).toBe(0);
        for (let z = METRO.LANE[0]; z <= METRO.LANE[1]; z++) expect(level.lights[z * level.w + cx]).toBe(0);
      }
    }
  });

  it('gjerdet: ut og inn bare gjennom åpne dører, ikke gjennom setene, veggene eller ned i sporet', () => {
    const tx = spec.docks[0], r = 0.3;
    const door = tx + spec.doors[1];
    const platform = [door, METRO.PLATFORM[1] + 0.5];
    // Inn gjennom en åpen dør, et skritt om gangen (som gåeren).
    let at = platform;
    for (let k = 0; k < 30; k++) at = fence(spec, tx, true, at, [at[0], Math.min(spec.z, at[1] + 0.08)], r);
    expect(at).toEqual([door, spec.z]);
    // Lukket: man blir stående på perrongen – og inne, mot døra, blir man stående i vogna.
    at = platform;
    for (let k = 0; k < 30; k++) at = fence(spec, tx, false, at, [at[0], at[1] + 0.08], r);
    expect(at[1]).toBeLessThanOrEqual(spec.lane[1] - r);
    at = [door, spec.z];
    for (let k = 0; k < 30; k++) at = fence(spec, tx, false, at, [at[0], at[1] - 0.08], r);
    expect(at[1]).toBeGreaterThan(spec.lane[1]);
    // Ved siden av dørene stenger vogna (og sporet), også med dørene åpne.
    const wall = tx + (spec.doors[0] + spec.doors[1]) / 2;
    expect(fence(spec, tx, true, [wall, platform[1]], [wall, spec.lane[1] + 0.2], r)[1]).toBeLessThanOrEqual(spec.lane[1] - r);
    // Inne: midtgangen, ikke inn i setene.
    const [, z] = fence(spec, tx, false, [wall, spec.z], [wall, spec.z + 1.2], r);
    expect(z).toBeLessThanOrEqual(spec.z + spec.aisle - r);
    expect(inCar(spec, tx, wall, spec.z)).toBe(true);
    expect(onCarFloor(spec, tx, door, spec.lane[1] + 0.1)).toBe(true);
    expect(onCarFloor(spec, tx, tx + spec.half[0] + 1, spec.z)).toBe(false);
  });

  it('dørbladene som glir er dørene mot perrongen, der gjerdet slipper en gjennom', () => {
    const doors = OBJECTS.metrocar.slideDoors;
    expect(doors.at.map((x) => +x.toFixed(1))).toEqual(spec.doors.map((x) => +x.toFixed(1)));
    expect(doors.half).toBeCloseTo(spec.doorHalf, 1);
    expect(doors.side).toBe(-1); // perrongen er nord for sporet (mindre z)
    expect(spec.z).toBeGreaterThan(spec.lane[1]);
    const mid = (doors.from + doors.to) / 2, wall = -(doors.depth + 0.05);
    expect(leafOf(doors, -0.3, mid, wall)).toBe(-1);
    expect(leafOf(doors, 0.3, mid, wall)).toBe(1);
    expect(leafOf(doors, 2.2, mid, wall)).toBe(0); // veggen mellom dørene
    expect(leafOf(doors, 0.3, mid, -wall)).toBe(0); // dørene på den andre siden står
    expect(leafOf(doors, 0.3, doors.from - 0.1, wall)).toBe(0); // terskelen
    expect(leafOf(doors, 0.3, mid, -0.5)).toBe(0); // stengene inne
    expect(METRO.CAR_FLOOR).toBeCloseTo(doors.from, 1); // bladene begynner ved gulvet
  });

  it('det rister mer i fart og dunker ved skjøtene', () => {
    const amp = (flow) => Math.max(...Array.from({ length: 200 }, (_, k) => Math.abs(shake(flow, k * 0.013, 5).y)));
    expect(amp(RIDE.V)).toBeGreaterThan(amp(0));
    expect(shake(RIDE.V, 0, 0).y).toBeLessThan(shake(RIDE.V, 0, RIDE.JOINT / 2).y);
  });
  it('kollisjonen regner med vognas gulv (walker.carry), ikke sporet under, på begge stasjonene', () => {
    for (const tx of spec.docks) {
      const carry = (x, z) => (onCarFloor(spec, tx, x, z) ? spec.y : null);
      const [x, z] = [tx + spec.doors[1], spec.lane[1] + 0.35]; // inne ved døra, over sporet
      expect(floorAt(level, Math.floor(x), Math.floor(z))).toBeLessThan(spec.y - 0.5);
      const out = moveCircle(level, x, z, 0, -2, 0.28, true, spec.y, 1.7, carry);
      expect(out[1]).toBeLessThan(spec.lane[1] - 1); // ute på perrongen
      expect(moveCircle(level, x, z, 0, -2, 0.28, true, spec.y, 1.7)[1]).toBeGreaterThan(spec.lane[1] - 0.5); // uten: en meter opp
    }
  });
});
