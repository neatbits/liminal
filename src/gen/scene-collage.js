// Nivå 63 i Noclip, rommene av biter (brev 63: «The rooms here are made of pieces of the others. A pool with a school clock. A hotel
// corridor with a car parked in it.»): innenfor inngangen en smal lobby med en resepsjonsbjelle, så en hotellgang med dører på begge
// sider – og en bil parkert inntil den ene veggen. Gangen ender i en bassenghall om natten der tingene ikke hører hjemme: en
// skoleklokke over vannet, seterader fra en flyplass vendt mot bassenget, skolepulter, en sykehusseng, en bagasjetralle. Bilen er
// nivåets sperreting (gen/gate-items.js). Ren logikk.
import { TILE, LIGHT } from '../core/level.js';
import { OBJECTS } from '../core/objects.js';
import { fillRect } from './util.js';
import { hall, lightGrid, windowRow, put } from './scene-kit.js';

export const COLLAGE = {
  SIZE: [66, 36],
  HEIGHT: 3.6, // m i bassenghallen
  LOBBY: 4, // ruter: lobbyen innenfor inngangen (gangen inn kommer i hvilken som helst rad)
  CORRIDOR: [20, 5], // hotellgangen: lengde og bredde (ruter)
  CORRIDOR_CEIL: 26, // dm under taket i gangen
  DOORS: 3, // ruter mellom dørene i gangen
  CAR: 9, // ruter inn i gangen der bilen står (midten)
  POOL: 4, // ruter fra hallens vegger til bassengkanten
  CLOCK: 2.6, // skoleklokken er altfor stor (o.scale), så den synes over hele vannet
  FOG: 0.45, // ganget med temaets og stemningens tåke: man skal se klokken fra gangen
};

export function collageLevel(rand, name, { margin = 8 } = {}) {
  const { SIZE, HEIGHT, LOBBY, CORRIDOR: [len, wide], CORRIDOR_CEIL, DOORS, CAR, POOL, CLOCK, FOG } = COLLAGE;
  const { level, x0, x1, z0, z1 } = hall('pool', SIZE, HEIGHT, name, margin);
  const { w } = level;
  const zc = Math.floor((z0 + z1) / 2);
  const [cz0, cz1] = [zc - Math.floor(wide / 2), zc + Math.floor(wide / 2)];
  const [cx0, cx1] = [x0 + LOBBY, x0 + LOBBY + len - 1];
  // Massivt mellom lobbyen og hallen, utenom gangen.
  fillRect(level, cx0, z0, cx1, z1, TILE.WALL);
  fillRect(level, cx0, cz0, cx1, cz1, TILE.FLOOR);
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= cx1; x++) if (level.tiles[z * w + x] === TILE.FLOOR) level.ceilings[z * w + x] = CORRIDOR_CEIL;
  put(level, 'bellstand', x0 + 1, zc, 3); // resepsjonsbjella i lobbyen, mot gangen
  // Bilen: inntil sørveggen i gangen, på langs (rot 1), med gjennomsiktige ruter og modellert interiør.
  const car = put(level, 'smallcar', cx0 + CAR, cz1 - 1, 1, { gateSpot: true });
  const carSpan = [car.x - 3, car.x + 3];
  // Dørene på begge sider (de går ingen steder), ikke der bilen står.
  for (let x = cx0 + 1; x <= cx1 - 1; x += DOORS) {
    put(level, 'walldoor', x, cz0, 0);
    if (x < carSpan[0] || x > carSpan[1]) put(level, 'walldoor', x, cz1, 2);
  }
  lightGrid(level, [cx0, cz0, cx1, cz1], [4, wide], [1, Math.floor(wide / 2)]);
  lightGrid(level, [x0, z0, cx0 - 1, z1], [LOBBY, 5], [1, 2]);
  // Bassenghallen: vinduer mot natten i begge langveggene, et basseng midt i.
  const [hx0, hx1] = [cx1 + 1, x1];
  windowRow(level, 0, hx0, hx1, 4);
  windowRow(level, level.h - 1, hx0, hx1, 4);
  fillRect(level, hx0 + POOL, z0 + POOL, hx1 - POOL, z1 - POOL, TILE.WATER);
  lightGrid(level, [hx0, z0, hx1, z1], [5, 5], [2, 2], LIGHT.ON);
  // Bitene av de andre: skoleklokken på endeveggen over vannet, flyplassetene mot bassenget, skolepulter, sykehussenga, tralla.
  // Løftet regnes i klokkens egen skala (lift 1,95 m × CLOCK): ned igjen, så den henger midt på veggen.
  put(level, 'clock', hx1, zc, 1, { scale: CLOCK, lift: 2.4 - OBJECTS.clock.lift * CLOCK });
  for (let x = hx0 + POOL + 1; x + 1 <= hx1 - POOL - 1; x += 3) if ((x - hx0) % 9 !== 2) put(level, 'airportseats', x, z1 - 1, 2);
  for (const dx of [2, 4]) {
    put(level, 'desk2', hx0 + dx, z0 + 1, 0);
    put(level, 'foldingchair', hx0 + dx, z0 + 2, 2);
  }
  put(level, 'hospitalbed', hx1 - 2, z0 + 1, 0);
  put(level, 'luggagecart', hx0 + 1, z1 - 2, 1);
  level.fog = FOG;
  return level;
}
