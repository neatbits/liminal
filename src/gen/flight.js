// Flyturen over betongbyen (Noclip 39): to saler av rosa betong på toppen av hvert sitt tårn i den nesten endeløse byen man ellers bare
// ser gjennom vinduene i betongsalene (core/window-views.js), med lufta imellom og gatene 64 m nede. Gangen inn kommer i den vestre
// salen, der et lite mikrofly står med nesen mot en åpning i sørveggen og en balkong ut i lufta. Mellom salene står en mur av høye
// tårnskiver (RIDGE) tvers over byen, med sprekker for smale for vingene – bare ett gap langt i sør. En rekke røde lys på master
// (route) viser veien: sørover langs muren, gjennom gapet, og inn på en lang innflyging nordover mot rullebanen, taket på en lang
// blokk som går rett inn i den østre salen – med gangen ut. Til fots kommer man ikke over. Lufta, balkongen og rullebanen er under åpen
// himmel (core/sky-cells.js); byen selv er world/flight-city.js, flyet world/microlight.js, innflygingen world/flight-approach.js og
// lysene world/flight-lights.js. Ren logikk.
import { createLevel, TILE, LIGHT } from '../core/level.js';
import { OPEN } from '../core/sky-cells.js';
import { objectFits } from '../core/objects.js';
import { DOOR } from '../core/doors.js';
import { door } from './scene-kit.js';

export const FLIGHT = Object.freeze({
  DEPTH: 39, // nivået i Noclip
  THEME: 'concrete',
  W: 128, // så bredt et nivå kan være (core/level.js MAX_SIZE)
  H: 128,
  FLOOR: 2, // m: gulvet i salene, på balkongen og rullebanen, i høyde med gangene inn og ut (gen/zones.js zoneBase); lufta er 0
  ROOF: 10, // m: taket i salene
  GROUND: -62, // m: gatene i byen
  WEST: [7, 26, 36, 44], // veggene rundt den vestre salen: x0, z0, x1, z1 (endeveggene står i gangene, så de munner rett inn i salene)
  EAST: [92, 22, 120, 43],
  LAUNCH: [18, 45, 30, 60], // balkongen ut fra den vestre salen (åpen mot sør, langs muren)
  RUNWAY: [99, 44, 114, 125], // rullebanen inn til den østre (16 m bred, 82 m lang; man lander nordover)
  BAND: [28, 41], // radene gangene inn og ut kan komme i
  PLANE: [24.5, 33], // flyet, nesen mot sør
  RIDGE: [62, 76, 440, 470, 128], // muren: x0, x1, gapet z0–z1, de høyeste toppene (m)
  TOWER: [22, 257, 9, 40], // det runde tårnet ved gangbroen over kløften: x, z, radius, toppen (m)
  GLIDE: 0.0875, // innflygingen: 5° ned mot terskelen
  ROOFTOP: [41, 82, 57, 120], // taket på et tårn like sør for den vestre salen: man kan lande der og gå ut (åpent i begge endene)
  HOUSE: [42, 83, 48, 89], // tårnrommet på taket (veggene), med døren mot øst
  HOUSE_TOP: 5, // m: taket på tårnrommet
});

/**
 * Veien de røde lysene viser: [x, z, høyde] (m) fra balkongen, sørover langs muren, gjennom gapet og inn på innflygingen, som går rett
 * nordover langs midten av rullebanen og ned glidebanen til terskelen. Autopiloten i testen flyr den.
 */
function routeOf() {
  const [x0, , x1, z1] = FLIGHT.RUNWAY;
  const [cx, start] = [(x0 + x1 + 1) / 2, z1 + 1];
  const glide = (z) => +(FLIGHT.FLOOR + (z - start) * FLIGHT.GLIDE).toFixed(2);
  return [
    [24.5, 66, 6], [34, 92, 11], [46, 150, 15], [46, 300, 16], [48, 410, 15], [56, 452, 13],
    [82, 456, 13], [106, 446, 15], [120, 422, 18], [cx, 385, glide(385)], [cx, 300, glide(300)],
    [cx, 220, glide(220)], [cx, 170, glide(170)], [cx, start + 6, glide(start + 6)], [cx, start - 6, FLIGHT.FLOOR],
  ];
}

const rect = ([x0, z0, x1, z1], fn) => {
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) fn(x, z, z * FLIGHT.W + x);
};

/** En sal: vegger rundt, gulv i FLOOR og tak i ROOF, lamper i taket. colonnade: siden ('W' | 'S') med søyler og brystning mot lufta. */
function hall(level, r, colonnade) {
  const [x0, z0, x1, z1] = r;
  rect(r, (x, z, i) => {
    const edge = x === x0 || x === x1 || z === z0 || z === z1;
    const open = colonnade === 'W' ? x === x0 && z > z0 && z < z1 : colonnade === 'S' ? z === z1 && x > x0 && x < x1 : false;
    level.tiles[i] = !edge ? TILE.FLOOR : open ? ((colonnade === 'W' ? z - z0 : x - x0) % 4 === 2 ? TILE.PILLAR : TILE.FLOOR) : TILE.WALL;
    level.floors[i] = FLIGHT.FLOOR * 10;
    level.ceilings[i] = FLIGHT.ROOF * 10;
    level.below[i] = 0;
    level.lights[i] = !edge && (x - x0) % 6 === 3 && (z - z0) % 6 === 3 ? LIGHT.ON : 0;
  });
}

/** En åpning i veggen (ruter som blir gulv i salen). */
function opening(level, r) {
  rect(r, (x, z, i) => {
    level.tiles[i] = TILE.FLOOR;
    level.floors[i] = FLIGHT.FLOOR * 10;
    level.ceilings[i] = FLIGHT.ROOF * 10;
  });
}

/**
 * Et gulv ut i lufta: i FLOOR under åpen himmel. open: sidene uten vern – [dx, dz] for hver (balkongen er åpen bare i enden der flyet
 * ruller ut; rullebanen på alle sider unntatt mot salen, med lys langs kantene i stedet).
 */
function deck(level, r, open) {
  const [x0, z0, x1, z1] = r;
  rect(r, (x, z, i) => {
    level.tiles[i] = TILE.FLOOR;
    level.floors[i] = FLIGHT.FLOOR * 10;
    level.below[i] = 0;
  });
  const edges = [];
  for (const [dx, dz] of open) {
    if (dx) for (let z = z0; z <= z1; z++) edges.push(`${dx > 0 ? x1 : x0},${z},${dx},0`);
    else for (let x = x0; x <= x1; x++) edges.push(`${x},${dz > 0 ? z1 : z0},0,${dz}`);
  }
  level.openEdges = [...(level.openEdges ?? []), ...edges];
}

/**
 * Taket på et tårn like ved den vestre salen, med lufta rundt: åpent i begge endene, så man kan lande langs det, og et lite tårnrom
 * (vaktmesterens) med døren mot øst – lampa er på, det står et skrivebord med en lampe, en radio og en sofa, og ute en benk og lykter.
 */
function rooftop(level) {
  const [x0, z0, x1, z1] = FLIGHT.ROOFTOP;
  const [hx0, hz0, hx1, hz1] = FLIGHT.HOUSE;
  deck(level, FLIGHT.ROOFTOP, [[0, 1], [0, -1]]);
  rect(FLIGHT.HOUSE, (x, z, i) => {
    const edge = x === hx0 || x === hx1 || z === hz0 || z === hz1;
    level.tiles[i] = edge ? TILE.WALL : TILE.FLOOR;
    level.ceilings[i] = FLIGHT.HOUSE_TOP * 10;
    level.lights[i] = x === (hx0 + hx1) >> 1 && z === (hz0 + hz1) >> 1 ? LIGHT.ON : 0;
  });
  const dz = (hz0 + hz1) >> 1;
  door(level, hx1, dz, DOOR.CLOSED);
  level.ceilings[dz * FLIGHT.W + hx1] = FLIGHT.HOUSE_TOP * 10;
  put(level, 'desk2', hx0 + 2, hz0 + 1, 0);
  put(level, 'tablelamplit', hx0 + 2, hz0 + 1, 0);
  put(level, 'radio', hx0 + 2, hz0 + 1, 0);
  put(level, 'officechair', hx0 + 2, hz0 + 2, 2);
  put(level, 'sofa', hx0 + 3, hz1 - 1, 2);
  put(level, 'clock', hx0 + 4, hz0 + 1, 0);
  put(level, 'fan', hx0 + 3, dz, 0);
  // Ute: en benk med utsikt mot muren, lykter i hjørnene.
  put(level, 'gardenbench', x1, (z0 + z1) >> 1, 3);
  for (const [x, z] of [[x0, z0 + 9], [x1, z0 + 1], [x0, z1], [x1, z1]]) put(level, 'snowlamp', x, z, 0);
}

/** Setter gjenstanden der den passer. */
function put(level, id, x, z, rot) {
  const o = { id, x, z, rot };
  const next = [...level.objects, o];
  if (objectFits({ ...level, objects: next }, o, next)) level.objects = next;
}

/**
 * Nivået. level.flight = { plane: { x, z, yaw }, beacon: [x, y, z], halls, launch, landing, ridge, route, glide, tower, floor, roof,
 * ground } – flyet i den vestre salen (nesen mot øst; yaw som gåeren: fram = (−sin, −cos)), lyset over døren inn til den østre salen,
 * salene, balkongen og rullebanen ([x0, z0, x1, z1]), muren, veien lysene viser, glidebanen, tårnet ved gangbroen, taket med tårnrommet
 * (rooftop: { rect, house, top }) og høydene (m).
 */
export function flightLevel(rand, name) {
  const { W, H } = FLIGHT;
  const level = createLevel({ theme: FLIGHT.THEME, w: W, h: H, height: FLIGHT.ROOF, name });
  level.below = new Uint8Array(W * H);
  // Lufta: alt innenfor gangene i endene.
  rect([8, 1, W - 9, H - 2], (x, z, i) => {
    level.tiles[i] = TILE.FLOOR;
    level.ceilings[i] = OPEN;
    level.below[i] = 1;
  });
  hall(level, FLIGHT.WEST, 'S');
  hall(level, FLIGHT.EAST, 'W');
  const [lx0, lz0, lx1, lz1] = FLIGHT.LAUNCH;
  const [rx0, , rx1] = FLIGHT.RUNWAY;
  opening(level, [lx0, FLIGHT.WEST[3], lx1, FLIGHT.WEST[3]]);
  opening(level, [rx0, FLIGHT.EAST[3], rx1, FLIGHT.EAST[3]]);
  deck(level, FLIGHT.LAUNCH, [[0, 1]]);
  deck(level, FLIGHT.RUNWAY, [[-1, 0], [1, 0], [0, 1]]);
  rooftop(level);
  // Lyktene langs balkongen (utenfor vingene), og noen benker langs søylegangene.
  for (let z = lz0 + 3; z <= lz1 - 1; z += 5) [put(level, 'snowlamp', lx0, z, 1), put(level, 'snowlamp', lx1, z, 3)];
  for (const x of [13, 21, 29]) put(level, 'gardenbench', x, FLIGHT.WEST[1] + 1, 2);
  for (const z of [27, 35]) put(level, 'gardenbench', FLIGHT.EAST[0] + 1, z, 1);
  level.fog = 0.42; // disen over byen: lettere enn i betongsalene, så man ser et stykke
  level.bright = 1.1;
  level.scene = 'flight'; // håndbygd: stemningen og spesialrommene endrer det ikke (gen/zones.js)
  level.seamBand = FLIGHT.BAND; // gangene inn og ut kommer i salene
  level.flight = {
    plane: { x: FLIGHT.PLANE[0], z: FLIGHT.PLANE[1], yaw: Math.PI },
    beacon: [(rx0 + rx1 + 1) / 2, FLIGHT.FLOOR + 9, FLIGHT.EAST[3] + 0.5],
    halls: [FLIGHT.WEST, FLIGHT.EAST],
    launch: FLIGHT.LAUNCH,
    landing: FLIGHT.RUNWAY,
    ridge: FLIGHT.RIDGE,
    route: routeOf(),
    glide: FLIGHT.GLIDE,
    tower: FLIGHT.TOWER,
    rooftop: { rect: FLIGHT.ROOFTOP, house: FLIGHT.HOUSE, top: FLIGHT.HOUSE_TOP },
    floor: FLIGHT.FLOOR,
    roof: FLIGHT.ROOF,
    ground: FLIGHT.GROUND,
    reach: 1200, // m ut fra midten: stort åpent byrom å fly fritt over
  };
  level.spawn = { x: FLIGHT.WEST[0] + 1.5, z: FLIGHT.PLANE[1], a: -Math.PI / 2 };
  void rand;
  return level;
}
