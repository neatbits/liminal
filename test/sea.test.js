// Havet i Noclip (nivå 78, gen/sea.js): kaiene og bryggene, bølgene som legger seg inn mot land og går videre forbi kartet
// (world/sea.js), og båten man styrer over (world/sea-boat.js).
import { describe, expect, it } from 'vitest';
import { TILE, WATER_SURFACE } from '../src/core/level.js';
import { mulberry32 } from '../src/core/rng.js';
import { objectGround, walkBlockers } from '../src/core/objects.js';
import { seaLevel, SEA, SEA_THEME } from '../src/gen/sea.js';
import { makeZone } from '../src/gen/zones.js';
import { resolveCircle } from '../src/world/collision.js';
import { poser } from '../src/core/object-pose.js';
import { noclipLevel } from '../src/gen/noclip-levels.js';
import { SEAM } from '../src/gen/zone-corridor.js';
import { SWELL, swellAt, swellSlope, roomSwell, roomScale } from '../src/world/swell.js';
import { seaCalm, seaRing, seaHeight, seaSpan } from '../src/world/sea.js';
import { buildWaterData } from '../src/world/water/geometry.js';
import { packMeshes } from '../src/world/world-meshes.js';
import { SEA_BOAT, seaBoat, steerSea, floatSea, hullDistance, shoreSpot, onBoat, HULL, waterline, hullShape, HULL_BINS, HULL_SHAPE } from '../src/world/sea-boat.js';

const level = seaLevel(mulberry32(3), 'Sea', { edge: SEAM.S });
const tile = (x, z) => level.tiles[Math.floor(z) * level.w + Math.floor(x)];
const open = (x, z) => tile(x, z) === TILE.WATER && !objectGround(level, x, z);
const ground = (x, z) => objectGround(level, x, z)?.y ?? (tile(x, z) === TILE.FLOOR ? 0 : null);

describe('havet', () => {
  it('to kaier med hav mellom og forbi dem, bryggene i kaihøyde og båten fortøyd', () => {
    const mid = SEA.H / 2;
    expect(tile(SEAM.S + 2, mid)).toBe(TILE.FLOOR);
    expect(tile(SEA.W - SEAM.S - 2, mid)).toBe(TILE.FLOOR);
    expect(tile(SEA.W / 2, mid)).toBe(TILE.WATER);
    expect(tile(SEAM.S + 2, 3)).toBe(TILE.WATER); // nord for kaien: hav
    expect(level.objects.filter((o) => o.id === 'pier')).toHaveLength(2);
    expect(level.objects.some((o) => o.id === 'lotlamp')).toBe(true); // lyset over havnen
    const deck = objectGround(level, SEAM.S + SEA.QUAY + 2, mid + 0.5);
    expect(deck.y).toBeGreaterThan(-0.05);
    expect(deck.y).toBeLessThan(0.1); // dekket i kaihøyde, over vannet
    const boat = seaBoat(level.sea.boat);
    expect(HULL.every((p) => open(...onBoat(boat, p)))).toBe(true); // ligger fritt
    expect(hullDistance(boat, SEAM.S + SEA.QUAY + 2, mid + 1)).toBeLessThan(SEA_BOAT.REACH); // fra bryggen går man om bord
  });

  it('har et fyr på en holme: båten, bølgene og den som svømmer, stopper ved klippen', () => {
    const o = level.objects.find((q) => q.id === 'lighthouse');
    expect(o).toBeTruthy();
    const p = poser(level)(o);
    expect(p.z + p.d / 2).toBeLessThan(SEA.H / 2 - 6); // nord for overfarten
    expect(open(p.x, p.z)).toBe(true); // vann under den …
    expect(seaCalm(level)(p.x, p.z)).toBe(0); // … men rolig: land for bølgene
    // Svømmer man mot klippen (kroppen i vannflaten, bunnen 6 m nede), blir man skjøvet ut.
    const edge = p.z + p.d / 2;
    const [, z] = resolveCircle(level, p.x, edge - 0.1, 0.3, -SEA.DEPTH / 10, 1.7);
    expect(z).toBeGreaterThan(edge);
  });

  it('er nivå 78 i Noclip, med gangene inn og ut på kaiene', () => {
    expect(noclipLevel(78)).toMatchObject({ theme: SEA_THEME, layout: null });
    const zone = makeZone({ index: 77 });
    expect(zone.level.theme).toBe(SEA_THEME);
    for (const row of [zone.entry, zone.exit]) {
      expect(row).toBeGreaterThanOrEqual(zone.level.seamBand[0]);
      expect(row + SEAM.ROWS).toBeLessThanOrEqual(zone.level.seamBand[1]);
    }
    expect(zone.level.sea.boat).toBeTruthy();
  });
});

describe('bølgene på havet', () => {
  it('er de samme dønningene, bare lengre og høyere', () => {
    const s = SWELL.SEA.SCALE;
    expect(swellAt(7 * s, 3 * s, 2 * Math.sqrt(s), s)).toBeCloseTo(swellAt(7, 3, 2));
    const [gx, gz] = swellSlope(10, 4, 1, s), e = 1e-3;
    expect(gz).toBeCloseTo((swellAt(10, 4 + e, 1, s) - swellAt(10, 4 - e, 1, s)) / (2 * e), 4);
    expect(gx).toBeCloseTo((swellAt(10 + e, 4, 1, s) - swellAt(10 - e, 4, 1, s)) / (2 * e), 4);
    expect(roomSwell(level)).toBe(SWELL.SEA.AMP);
    expect(roomSwell(level)).toBeGreaterThan(SWELL.LEVELS.at(-1).amp); // større enn de største i bassengene
    expect(roomScale(level)).toBe(s);
    expect(roomScale({ waves: 3 })).toBe(1);
  });

  it('legger seg inn mot kaien og bryggene, og står fullt ute', () => {
    const calm = seaCalm(level);
    const west = SEAM.S + SEA.QUAY;
    expect(calm(west, SEA.H / 2 - 6)).toBeLessThan(0.02); // kaikanten
    expect(calm(SEA.W / 2, SEA.H / 2)).toBe(1);
    expect(calm(SEA.W / 2, -50)).toBe(1); // utenfor kartet
    expect(calm(west + 1, SEA.H / 2 - 6)).toBeLessThan(calm(west + 4, SEA.H / 2 - 6));
    const h = seaHeight(level, 3);
    expect(Math.abs(h(west, SEA.H / 2 - 6) - WATER_SURFACE)).toBeLessThan(0.02);
  });

  it('går videre forbi kartet, i samme høyde langs kanten', () => {
    const data = buildWaterData(level);
    expect(data.ring.vertexCount).toBeGreaterThan(1000);
    const xs = [];
    for (let i = 0; i < data.ring.vertexCount; i++) xs.push(data.ring.pos[i * 3]);
    expect(Math.min(...xs)).toBeLessThan(-300);
    expect(Math.max(...xs)).toBeGreaterThan(level.w + 300);
    // Langs kanten (z = 1) har vannet inne og ringen samme demping.
    const ring = seaRing(level, () => [1, 1, 1], seaCalm(level));
    const k = ring.pos.findIndex((v, i) => i % 3 === 0 && v === 60 && ring.pos[i + 1] === -1) / 3;
    expect(k).toBeGreaterThan(0);
    expect(ring.edge[k]).toBeCloseTo(seaCalm(level)(60, 1));
  });

  it('tar over ved skjøtene i Noclip, der området klippes: ingen stripe uten vann', () => {
    const [x0, x1] = seaSpan(level);
    expect([x0, x1]).toEqual([SEAM.S, level.w - SEAM.S]);
    const data = buildWaterData(level);
    const inner = [];
    for (let i = 0; i < data.vertexCount; i++) inner.push(data.pos[i * 3]);
    expect(Math.min(...inner)).toBeGreaterThanOrEqual(x0);
    expect(Math.max(...inner)).toBeLessThanOrEqual(x1);
    // Ringen dekker stripen fra kanten av kartet inn til skjøten, langs hele kartet.
    const ring = data.ring;
    const covers = (x, z) => {
      for (let t = 0; t < ring.index.length; t += 3) {
        const p = [0, 1, 2].map((k) => ring.index[t + k] * 3).map((i) => [ring.pos[i], -ring.pos[i + 1]]);
        const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]);
        if (x >= Math.min(...xs) && x <= Math.max(...xs) && z >= Math.min(...zs) && z <= Math.max(...zs)) return true;
      }
      return false;
    };
    expect(covers(2, 10)).toBe(true);
    expect(covers(SEAM.S - 1, 50)).toBe(true); // kanten er vegg i Noclip (gen/zones.js): der er det ringen
    const zone = makeZone({ index: 77 }).level;
    expect(seaCalm(zone)(SEAM.S - 2, 50)).toBeGreaterThan(0.2); // og bølger, ikke flatt vann
    expect(covers(level.w - 2, 50)).toBe(true);
    // Også når området lages i bakgrunnen (view3d/zone-worker.js): ringen følger med vannet.
    const packed = packMeshes(data);
    expect(packed.ring.vertexCount).toBe(ring.vertexCount);
    expect(packed.ring.pos).toBeInstanceOf(Float32Array);
    expect(packed.ring.bed).toEqual(ring.bed); // bunnen under ringen, like dyp som havet
    expect(ring.bed.y).toBeCloseTo(-SEA.DEPTH / 10 - 0.02);
  });

  it('bryggen stenger for den som svømmer (kroppen i vannflaten), ikke bare for den som går', () => {
    const pier = level.objects.find((o) => o.id === 'pier');
    const bottom = -SEA.DEPTH / 10;
    expect(walkBlockers(level, pier.x, pier.z, bottom, 0.45, 1.7).length).toBeGreaterThan(0);
  });
});

describe('båten', () => {
  it('går dit baugen peker med gass, og svinger med roret', () => {
    const b = seaBoat({ x: 60, z: 30, yaw: Math.PI / 2 });
    for (let k = 0; k < 150; k++) steerSea(b, { throttle: 1, steer: 0 }, 1 / 30, open);
    expect(b.x - 60).toBeGreaterThan(10);
    expect(b.v).toBeGreaterThan(SEA_BOAT.SPEED * 0.85);
    const yaw = b.yaw;
    for (let k = 0; k < 30; k++) steerSea(b, { throttle: 1, steer: 1 }, 1 / 30, open);
    expect(b.yaw).toBeGreaterThan(yaw); // A: mot babord
  });

  it('støter i kaien og blir liggende, og kommer seg løs bakover', () => {
    const b = seaBoat({ x: 90, z: 34, yaw: Math.PI / 2 });
    let hit = 0;
    for (let k = 0; k < 600; k++) hit = Math.max(hit, steerSea(b, { throttle: 1, steer: 0 }, 1 / 30, open));
    expect(hit).toBeGreaterThan(1);
    expect(HULL.every((p) => open(...onBoat(b, p)))).toBe(true);
    const x = b.x;
    for (let k = 0; k < 90; k++) steerSea(b, { throttle: -1, steer: 0 }, 1 / 30, open);
    expect(b.x).toBeLessThan(x - 1);
  });

  it('stamper og ruller etter bølgene', () => {
    const b = seaBoat({ x: 60, z: 30, yaw: 0 }, WATER_SURFACE);
    for (let k = 0; k < 200; k++) floatSea(b, (x, z) => WATER_SURFACE + 0.1 * z, 1 / 30); // stiger framover (+z)
    expect(b.pitch).toBeLessThan(-0.05); // baugen opp
    expect(Math.abs(b.roll)).toBeLessThan(1e-6);
    for (let k = 0; k < 200; k++) floatSea(b, (x) => WATER_SURFACE + 0.1 * x, 1 / 30); // stiger mot babord (+x)
    expect(b.roll).toBeGreaterThan(0.05);
  });

  it('vannet klippes etter skrogets form i vannlinjen, målt fra trekantene', () => {
    // Et skrog med rette sider (x = ±1, z −2..2) som smalner til baugen (z 2..3): fire vegger, fra y 0 til 2.
    const wall = ([x0, z0], [x1, z1]) => [x0, 0, z0, x1, 0, z1, x1, 2, z1, x0, 0, z0, x1, 2, z1, x0, 2, z0];
    const pos = [...wall([1, -2], [1, 2]), ...wall([-1, -2], [-1, 2]), ...wall([1, 2], [0, 3]), ...wall([-1, 2], [0, 3])];
    const { half, widths } = waterline([{ pos }], 1);
    expect(half).toBeCloseTo(3);
    expect(widths).toHaveLength(HULL_BINS + 1);
    const at = (z) => widths[Math.round(((z / half) * 0.5 + 0.5) * HULL_BINS)];
    expect(at(0)).toBeCloseTo(1);
    expect(at(2.6)).toBeLessThan(0.7); // smalere mot baugen
    expect(at(-2.9)).toBe(0); // bak skroget: ikke klippet
  });

  it('og i flere høyder: i en bølgedal står vannet lavere på skroget, der det er smalere', () => {
    // Et V-formet skrog: sidene går fra x = ±0,5 ved kjølen til ±1,5 to meter opp, z −2..2.
    const side = (s) => [s * 0.5, 0, -2, s * 0.5, 0, 2, s * 1.5, 2, 2, s * 0.5, 0, -2, s * 1.5, 2, 2, s * 1.5, 2, -2];
    const shape = hullShape([{ pos: [...side(1), ...side(-1)] }]);
    const n = HULL_BINS + 1, mid = HULL_BINS / 2;
    expect(shape.widths).toHaveLength(HULL_SHAPE.LEVELS * n);
    const at = (k) => shape.widths[k * n + mid];
    expect(at(0)).toBeCloseTo(0.5 + shape.y0 / 2); // lavest: smalest
    expect(at(HULL_SHAPE.LEVELS - 1)).toBeCloseTo(0.5 + (shape.y0 + shape.dy * (HULL_SHAPE.LEVELS - 1)) / 2);
    expect(shape.y0).toBeLessThan(SEA_BOAT.DRAFT);
    expect(shape.y0 + shape.dy * (HULL_SHAPE.LEVELS - 1)).toBeGreaterThan(SEA_BOAT.DRAFT);
  });

  it('går i land på bryggen ved havnen, ikke ute på havet', () => {
    const mid = SEA.H / 2;
    const b = seaBoat({ x: SEA.W - SEAM.S - SEA.QUAY - 3.5, z: mid + 0.5 + 1.41 + SEA.MOOR, yaw: Math.PI / 2 });
    const spot = shoreSpot(b, ground);
    expect(spot).toBeTruthy();
    expect(ground(spot.x, spot.z)).toBeCloseTo(spot.y);
    expect(shoreSpot(seaBoat({ x: 60, z: 30, yaw: 0 }), ground)).toBeNull();
  });
});
