// Krittet (world/chalk-marks.js chalkSpot): merket havner på veggen man ser på, innen rekkevidde, i høyden man ser, og med en pil
// langs veggen når man står på skrå mot den – aldri på et vindu, en dør eller gjennom et hjørne.
import { describe, expect, it } from 'vitest';
import { createLevel, TILE } from '../src/core/level.js';
import { paintWindows } from '../src/core/windows.js';
import { CHALK, chalkSpot, chalkBoard, boardPoint } from '../src/world/chalk-marks.js';

function room() {
  const level = createLevel({ theme: 'backrooms', w: 10, h: 10 });
  for (let z = 1; z < 9; z++) for (let x = 1; x < 9; x++) level.tiles[z * 10 + x] = TILE.FLOOR;
  return level;
}
const EYE = 1.62;

describe('krittmerket på veggen', () => {
  it('havner på veggen man ser rett på, litt ut fra den, i øyehøyde', () => {
    const s = chalkSpot(room(), 5.5, 2, EYE, 0, 0); // mot nord (−z): veggen er rad 0, flaten z = 1
    expect(s).toMatchObject({ nx: 0, nz: 1, arrow: 0 });
    expect(s.x).toBeCloseTo(5.5);
    expect(s.z).toBeCloseTo(1 + CHALK.OUT);
    expect(s.y).toBeCloseTo(EYE);
    const east = chalkSpot(room(), 8, 5.5, EYE, -Math.PI / 2, 0); // mot øst (+x): flaten x = 9
    expect(east).toMatchObject({ nx: -1, nz: 0 });
    expect(east.x).toBeCloseTo(9 - CHALK.OUT);
  });

  it('ser man ned eller opp, havner merket lavere eller høyere – men mellom kne og strak arm', () => {
    const down = chalkSpot(room(), 5.5, 2, EYE, 0, -0.5);
    expect(down.y).toBeLessThan(EYE);
    // Tett inntil veggen og nesten rett ned: kneet; rett opp: strak arm. Lenger unna rekker blikket ikke ned til veggen.
    expect(chalkSpot(room(), 5.5, 1.25, EYE, 0, -1.4).y).toBeCloseTo(CHALK.LOW);
    expect(chalkSpot(room(), 5.5, 1.25, EYE, 0, 1.4).y).toBeCloseTo(CHALK.HIGH);
    expect(chalkSpot(room(), 5.5, 1.5, EYE, 0, -1.4)).toBeNull();
  });

  it('får en pil langs veggen når man står på skrå, og den peker veien man ser', () => {
    const left = chalkSpot(room(), 5.5, 1.8, EYE, 0.7, 0); // mot nord og litt mot vest (−x)
    const right = chalkSpot(room(), 5.5, 1.8, EYE, -0.7, 0);
    // Pila peker langs (−nz, nx) · arrow: mot vest er (−1, 0).
    expect([-left.nz * left.arrow, left.nx * left.arrow]).toEqual([-1, 0]);
    expect(right.arrow).toBe(-left.arrow);
  });

  it('ingen merke for langt unna, på et vindu, eller når man står inntil et hjørne og ser inn i det', () => {
    expect(chalkSpot(room(), 5.5, 5, EYE, 0, 0)).toBeNull(); // 4 m unna
    const glass = room();
    paintWindows(glass, [[5, 0]], true);
    expect(chalkSpot(glass, 5.5, 2, EYE, 0, 0)).toBeNull();
    const door = room();
    door.tiles[0 * 10 + 5] = TILE.DOOR;
    expect(chalkSpot(door, 5.5, 2, EYE, 0, 0)).toBeNull(); // en dør er ikke vegg
  });
});

describe('tavlene man tegner på (chalkBoard, boardPoint)', () => {
  it('én per veggflate: punktet havner der det er, målt fra venstre ende sett mot veggen og fra gulvet', () => {
    const level = room();
    for (const [x, z, yaw, t] of [[5.3, 2, 0, [1, 0]], [8, 5.5, -Math.PI / 2, [0, 1]], [2, 5.5, Math.PI / 2, [0, -1]], [5.5, 8, Math.PI, [-1, 0]]]) {
      const s = chalkSpot(level, x, z, EYE, yaw, 0);
      const b = chalkBoard(level, s);
      expect([b.tx, b.tz], b.key).toEqual(t); // mot høyre når man ser mot veggen
      const [u, v] = boardPoint(b, s.x, s.y, s.z);
      expect(u).toBeGreaterThanOrEqual(0);
      expect(u).toBeLessThanOrEqual(b.w);
      expect(v).toBeCloseTo(EYE);
      expect(b.h).toBeLessThanOrEqual(CHALK.BOARD_H);
    }
    // To punkter på samme flate: samme tavle; på naboflaten: en annen, og punktet ligger rett utenfor kanten der.
    const a = chalkBoard(level, chalkSpot(level, 5.2, 2, EYE, 0, 0));
    expect(chalkBoard(level, chalkSpot(level, 5.8, 2, EYE, 0, 0)).key).toBe(a.key);
    const next = chalkSpot(level, 6.2, 2, EYE, 0, 0);
    expect(chalkBoard(level, next).key).not.toBe(a.key);
    expect(boardPoint(a, next.x, next.y, next.z)[0]).toBeCloseTo(1.2);
  });
});