// Andestua i Pool Day (gen/pool-gallery.js): et rom bak sørveggen som bare nås gjennom den lukkede døren, med plass til alle 96 endene på
// hyllene; og hoppet til det sjeldne i feilsøkingen (core/pool-wonders.js findTime).
import { describe, expect, it } from 'vitest';
import { poolDayLevel, POOL_DAY } from '../src/gen/pool-day.js';
import { GALLERY, gallerySpots } from '../src/gen/pool-gallery.js';
import { getTile, TILE } from '../src/core/level.js';
import { objectBox, objectPose } from '../src/core/object-pose.js';
import { doorInfo, DOOR } from '../src/core/doors.js';
import { ceilingAt } from '../src/core/heights.js';
import { KINDS } from '../src/core/pool-ducks.js';
import { findTime, bearAt } from '../src/core/pool-wonders.js';

const inRoom = (x, z) => x >= GALLERY.ROOM.x0 && x < GALLERY.ROOM.x1 + 1 && z >= GALLERY.ROOM.z0 && z < GALLERY.ROOM.z1 + 1;

describe('andestua', () => {
  const level = poolDayLevel();

  it('ligger bak sørveggen i hallen, og den eneste veien inn er den lukkede døren', () => {
    const [dx, dz] = GALLERY.DOOR;
    expect(dz).toBe(POOL_DAY.H - 1); // i hallens sørvegg
    expect(doorInfo(level, dx, dz)).toMatchObject({ state: DOOR.CLOSED, oneSided: false });
    // Fra rommet når man hallen bare gjennom døren: flomfyll uten den.
    const seen = new Set([`${GALLERY.ROOM.x0},${GALLERY.ROOM.z0}`]);
    const queue = [[GALLERY.ROOM.x0, GALLERY.ROOM.z0]];
    while (queue.length) {
      const [x, z] = queue.pop();
      for (const [nx, nz] of [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]]) {
        const key = `${nx},${nz}`;
        if (seen.has(key) || getTile(level, nx, nz) !== TILE.FLOOR) continue;
        seen.add(key);
        queue.push([nx, nz]);
      }
    }
    for (const key of seen) expect(inRoom(...key.split(',').map(Number)), key).toBe(true);
    expect(seen.size).toBe((GALLERY.ROOM.x1 - GALLERY.ROOM.x0 + 1) * (GALLERY.ROOM.z1 - GALLERY.ROOM.z0 + 1));
    expect(ceilingAt(level, 18, 30)).toBeCloseTo(GALLERY.CEILING, 5); // lavt og lunt
  });

  it('har en plass på hyllene til hver sort, inne i rommet, under taket og ikke oppå hverandre', () => {
    const spots = gallerySpots(level);
    expect(spots).toHaveLength(KINDS.length);
    for (const s of spots) {
      expect(inRoom(s.x, s.z), JSON.stringify(s)).toBe(true);
      expect(s.y).toBeLessThan(GALLERY.CEILING - 0.3);
    }
    for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) {
      const [a, b] = [spots[i], spots[j]];
      expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeGreaterThan(0.2);
    }
  });

  it('møblene i rommet står ikke inni hverandre (teppet ligger under, lampa står på bordet)', () => {
    const inside = level.objects.filter((o) => inRoom(o.x + 0.5, o.z + 0.5) && !['rug', 'tablelamplit'].includes(o.id));
    const boxes = inside.map((o) => [o.id, objectBox(objectPose(level, o))]);
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const [[a, p], [b, q]] = [boxes[i], boxes[j]];
      const overlap = p[0] < q[2] - 0.01 && q[0] < p[2] - 0.01 && p[1] < q[3] - 0.01 && q[1] < p[3] - 0.01;
      expect(overlap, `${a} og ${b}`).toBe(false);
    }
  });

  it('hallen er som før: sørveggen og hjørnet med peisen er der de var', () => {
    expect(getTile(level, 10, POOL_DAY.H - 1)).toBe(TILE.WALL);
    expect(getTile(level, 10, POOL_DAY.H - 2)).toBe(TILE.FLOOR);
    expect(level.objects.some((o) => o.id === 'fireplace' && o.z === 24 && o.fire)).toBe(true);
    expect(level.objects.some((o) => o.x === 18 && o.z === POOL_DAY.H - 2 && /plant/.test(o.id))).toBe(false); // ikke foran døren
  });
});

describe('hoppet i feilsøkingen', () => {
  it('finner neste gang noe skjer, eller null', () => {
    const t = findTime(0, (s) => bearAt(s) !== null, { step: 1 });
    expect(bearAt(t)).not.toBeNull();
    expect(bearAt(t - 1)).toBeNull();
    expect(findTime(0, () => false, { span: 100 })).toBeNull();
  });
});
