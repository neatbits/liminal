// Museet på Noclip 83, kinosalen på 28, og hotellene med vegglamper (gen/museum.js, gen/cinema.js, gen/hotel-dress.js).
import { describe, expect, it } from 'vitest';
import { makeZone } from '../src/gen/zones.js';
import { generateLevel } from '../src/gen/index.js';
import { walkReach } from '../src/gen/zone-paths.js';
import { OBJECTS, MAX_OBJECTS } from '../src/core/objects.js';
import { TILE } from '../src/core/level.js';

const ids = (level, id) => level.objects.filter((o) => o.id === id);
const crossable = ({ level, entry, exit }) => walkReach(level, 1.5, entry + 1.5)[(exit + 1) * level.w + level.w - 2] === 1;

describe('museet (Noclip 83)', () => {
  it('har tomme sokler, bildevegger, hvalen og én montere med brevet, og man kommer gjennom', () => {
    const zone = makeZone({ index: 82, letter: 82 });
    expect(ids(zone.level, 'museumplinth').length).toBeGreaterThan(14);
    expect(ids(zone.level, 'museumpanel')).toHaveLength(6);
    expect(ids(zone.level, 'whalebones')).toHaveLength(1);
    expect(ids(zone.level, 'lettercase')).toHaveLength(1);
    expect(crossable(zone)).toBe(true);
  });

  it('monteren står alltid med brevet mot den som kommer, og den andre betongsalen (42) er som før', () => {
    for (const mood of ['normal', 'liminal', 'uncanny']) expect(ids(makeZone({ index: 82, letter: 82, mood }).level, 'lettercase')[0].rot, mood).toBe(1);
    expect(ids(makeZone({ index: 41, letter: 41 }).level, 'museumplinth')).toHaveLength(0);
  });
});

describe('kinosalen (Noclip 28)', () => {
  it('har seter helt fram til lerretet, innenfor grensen for gjenstander, og en vei gjennom', () => {
    const zone = makeZone({ index: 27, letter: 27 }), { level } = zone;
    const screen = ids(level, 'cinemascreen')[0];
    const front = Math.max(...ids(level, 'cinemaseat').map((o) => o.x));
    expect(screen.scale).toBeGreaterThan(1.2);
    expect(screen.x - front).toBeLessThan(8);
    expect(level.objects.length).toBeLessThanOrEqual(MAX_OBJECTS);
    expect(crossable(zone)).toBe(true);
  });
});

describe('hotellene', () => {
  it('genererte hoteller får vegglamper på hele vegger, aldri for mange', () => {
    for (const seed of [1, 5, 9]) {
      const level = generateLevel({ theme: 'hotel', w: 40, h: 32, seed });
      const lamps = ids(level, 'hotelsconce');
      expect(lamps.length, `frø ${seed}`).toBeGreaterThan(4);
      expect(lamps.length).toBeLessThanOrEqual(18);
      expect(OBJECTS.hotelsconce.mount).toBe('wall');
    }
  });

  it('fontenene og kiosken i Noclip 23, 84 og 31 står der de skal', () => {
    for (const [depth, id] of [[23, 'fountain'], [84, 'fountain'], [31, 'kiosk']]) {
      const zone = makeZone({ index: depth - 1, letter: depth - 1 });
      const [o] = ids(zone.level, id);
      expect(o, `${id} på ${depth}`).toBeTruthy();
      if (id === 'fountain') expect(zone.level.tiles[o.z * zone.level.w + o.x]).toBe(TILE.WATER);
      expect(crossable(zone), `vei gjennom ${depth}`).toBe(true);
    }
  });
});
