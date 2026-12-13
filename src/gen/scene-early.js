// Tre håndbygde brev-scener i Noclip (gen/noclip-scenes.js), hver med sin sperreting (gateSpot: gen/gate-items.js):
// – nivå 9, sangen bak veggene (brev 9: «the song that was playing in the store … from behind the walls, about a bar behind»): en
//   spillehall med rader av maskiner, og bak bakveggen et lite personalrom der en kassettspiller spiller sangen. Man hører den
//   dempet gjennom veggen (level.soundSpots, hush: den stopper når man slår av spilleren, view3d/noclip-gate.js).
// – nivå 29, klokkene (brev 29: «The clocks in every classroom are right»): en skolegang med klasserom på begge sider og vinduer ut.
//   Klokkene viser den virkelige tiden (schoolclock, world/live-clocks.js). I det siste klasserommet er én stol på bakerste rad
//   dratt ut, og oppslagstavla henger på bakveggen.
// – nivå 30, isen (brev 30: «like walking on a frozen lake you've decided to trust»): en lesesal under blankt, stille vann, med en
//   smal gangbro tvers over, reolene på små øyer og et lesebord med en bankierlampe midt på.
// Ren logikk.
import { TILE, LIGHT } from '../core/level.js';
import { DOOR } from '../core/doors.js';
import { fillRect } from './util.js';
import { hall, lightGrid, windowRow, put, door, lamp } from './scene-kit.js';

export const SONG = { SIZE: [64, 32], HEIGHT: 3.2, STAFF: 5, ROOM: 15, ROWS: [10, 16, 22], GAP: 9, MUSIC: 1 };

/** 9: spillehallen, og personalrommet bak bakveggen der sangen spilles. */
export function songLevel(rand, name, { margin = 8 } = {}) {
  const { SIZE, HEIGHT, STAFF, ROOM, ROWS, GAP, MUSIC } = SONG;
  const { level, x0, x1, z0, z1 } = hall('arcade', SIZE, HEIGHT, name, margin);
  level.seamBand = [z0 + STAFF + 3, level.h - 3]; // gangene inn og ut kommer i hallen, ikke gjennom personalrommet (gen/zones.js addSeams)
  // Bakveggen: en rad med vegg ved z0 + STAFF, og bak den, helt i øst, personalrommet. Resten bak veggen er massivt.
  const wall = z0 + STAFF;
  const [sx0, sx1] = [x1 - ROOM - 2, x1 - 2];
  fillRect(level, x0, z0, x1, wall, TILE.WALL);
  fillRect(level, sx0, z0, sx1, wall - 1, TILE.FLOOR);
  const dx = sx0 + 2;
  door(level, dx, wall, DOOR.CLOSED); // døren inn er lukket: sangen høres gjennom den
  // Personalrommet: skap langs bakveggen, et bord med to stoler, kjøleskapet og kaffetrakteren på disken.
  for (let x = sx0 + 5; x <= sx1 - 1; x++) put(level, 'schoolcabinet', x, z0, 0);
  const mid = Math.floor((z0 + wall - 1) / 2) + 1;
  const tx = sx0 + 8;
  put(level, 'table', tx, mid, 0);
  const box = put(level, 'boombox', tx, mid, 0, { gateSpot: true });
  put(level, 'woodenchair', tx - 1, mid + 1, 2);
  put(level, 'woodenchair', tx + 1, mid - 1, 0);
  put(level, 'minifridge', sx1, wall - 1, 1);
  put(level, 'counter', sx1 - 2, wall - 1, 2);
  put(level, 'coffeebrewer', sx1 - 2, wall - 1, 2);
  lamp(level, tx, mid, LIGHT.FLICKER);
  // Sangen der spilleren står: dempet gjennom veggen ute i hallen (audio/placed-sources.js); hush: E slår den av.
  level.soundSpots = [{ kind: 'mallmuzak', x: box.x + 0.5, y: 1.1, z: box.z + 0.5, level: MUSIC, hush: true }];
  // Hallen: maskinene rygg mot rygg i lange rader på tvers, med ganger mellom og en åpning for hver GAP. rute.
  ROWS.forEach((z, r) => {
    for (let x = x0 + 5; x <= x1 - 5; x++) {
      if ((x - x0 + r * 3) % GAP === 0) continue;
      const id = (x + r) % 7 === 3 ? 'clawmachine' : 'arcade2';
      put(level, id, x, z, 2);
      put(level, id === 'clawmachine' ? 'arcade2' : id, x, z + 1, 0);
    }
  });
  for (let x = x0 + 6; x <= x1 - 6; x += 3) put(level, 'pinball', x, z1, 2);
  lightGrid(level, [x0, wall + 1, x1, z1], [6, 6], [3, 2]);
  level.bright = 0.86;
  return level;
}

export const CLOCKS = { SIZE: [64, 28], HEIGHT: 3.0, ROOMS: 4, ROOM: 9, DEEP: 10, HALL: 4 };

/** 29: skolegangen, med fire klasserom på hver side. Pultene vender mot tavla på østveggen, klokka henger ved siden av den. */
export function clocksLevel(rand, name, { margin = 8 } = {}) {
  const { SIZE, HEIGHT, ROOMS, ROOM, DEEP, HALL } = CLOCKS;
  const { level, x0, x1, z0, z1 } = hall('school', SIZE, HEIGHT, name, margin);
  const step = ROOM + 1;
  const rx0 = x0 + Math.floor((x1 - x0 + 1 - ROOMS * step - 1) / 2);
  const rx1 = rx0 + ROOMS * step;
  const [nz, sz] = [z0 + DEEP, z1 - DEEP]; // veggene mellom klasserommene og gangen
  fillRect(level, rx0, z0, rx1, nz, TILE.WALL);
  fillRect(level, rx0, sz, rx1, z1, TILE.WALL);
  // Gangen: skap langs begge veggene, ikke foran dørene.
  const doors = [];
  for (let k = 0; k < ROOMS; k++) {
    const wx = rx0 + k * step;
    for (const north of [true, false]) {
      const [a, b] = north ? [z0, nz - 1] : [sz + 1, z1];
      fillRect(level, wx + 1, a, wx + ROOM, b, TILE.FLOOR);
      windowRow(level, north ? 0 : level.h - 1, wx + 1, wx + ROOM, 3); // vinduer ut, på hver side
      const dz = north ? nz : sz;
      door(level, wx + 5, dz);
      doors.push(wx + 5);
      classroom(level, wx, north ? a : b, north ? 1 : -1, k === ROOMS - 1 && north);
    }
  }
  for (let x = rx0 + 1; x < rx1; x++) {
    if (doors.some((d) => Math.abs(d - x) <= 1) || level.tiles[nz * level.w + x] !== TILE.WALL) continue;
    put(level, 'schoolcabinet', x, nz + 1, 0);
    put(level, 'schoolcabinet', x, sz - 1, 2);
  }
  // Klokkene i forhallene, på endeveggene: de viser også riktig tid.
  put(level, 'schoolclock', rx0 - 1, Math.floor((z0 + nz) / 2), 1);
  put(level, 'schoolclock', rx1 + 1, Math.floor((z0 + nz) / 2), 3);
  lightGrid(level, [x0, nz + 1, x1, sz - 1], [HALL, 2], [1, 1]);
  lightGrid(level, [x0, z0, rx0 - 1, z1], [4, 5], [1, 2]);
  lightGrid(level, [rx1 + 1, z0, x1, z1], [4, 5], [1, 2]);
  return level;
}

/**
 * Et klasserom fra vestveggen wx, med ytterveggen i rad zEdge og gangen i retning dir (1 = sør). Tavla og klokka på østveggen,
 * lærerens pult foran tavla, elevene i to kolonner vendt mot tavla. last: oppslagstavla på bakveggen og en stol dratt ut.
 */
function classroom(level, wx, zEdge, dir, last) {
  const zm = zEdge + dir * 4; // midt i rommet (10 dype)
  const east = wx + CLOCKS.ROOM;
  put(level, 'chalkboard', east, zm, 1);
  put(level, 'schoolclock', east, zm - dir * 3, 1);
  put(level, 'desk', east - 2, zm, 3);
  put(level, 'officechair', east - 1, zm, 1);
  for (const row of [-3, -1, 1, 3]) {
    const z = zm + row * dir;
    if (Math.abs(z - zEdge) > 8) continue;
    for (const cx of [wx + 3, wx + 5]) {
      put(level, 'desk2', cx, z, 1);
      put(level, 'plasticchair', cx - 1, z, 3);
    }
  }
  for (let z = Math.min(zEdge, zEdge + dir * 8); z <= Math.max(zEdge, zEdge + dir * 8); z += 4) lamp(level, wx + 5, z);
  if (!last) return;
  // Bakerst: én stol dratt ut og snudd (brevet: «I sat in the back row»), og oppslagstavla på bakveggen bak den.
  const back = level.objects.filter((o) => o.id === 'plasticchair' && o.x === wx + 2).sort((a, b) => Math.abs(a.z - zm) - Math.abs(b.z - zm))[0];
  Object.assign(back, { rot: 2, off: [-0.2, 0.25] });
  put(level, 'corkboard', wx + 1, zm + dir * 2, 3, { gateSpot: true });
}

export const ICE = { SIZE: [62, 34], HEIGHT: 4.6, DEPTH: 5, WALK: 1, ISLANDS: [5, 9, 23, 27], FOG: 0.5 };

/** 30: lesesalen under stille vann, gangbroen tvers over, reolene på øyer og lesebordet midt på. */
export function iceLevel(rand, name, { margin = 8 } = {}) {
  const { SIZE, HEIGHT, DEPTH, WALK, ISLANDS, FOG } = ICE;
  const { level, x0, x1, z0, z1 } = hall('library', SIZE, HEIGHT, name, margin);
  const [wx0, wx1] = [x0 + 4, x1 - 4];
  const zc = Math.floor((z0 + z1) / 2);
  const xm = Math.floor((wx0 + wx1) / 2);
  fillRect(level, wx0, z0, wx1, z1, TILE.WATER);
  for (let z = z0; z <= z1; z++) for (let x = wx0; x <= wx1; x++) level.depths[z * level.w + x] = DEPTH;
  // Gangbroen og plattformen midt på, der lesebordet står.
  fillRect(level, wx0, zc - WALK, wx1, zc + WALK, TILE.FLOOR);
  fillRect(level, xm - 3, zc - 3, xm + 3, zc + 3, TILE.FLOOR);
  put(level, 'librarytable', xm, zc - 2, 0);
  put(level, 'bankerslamp', xm, zc - 2, 0, { gateSpot: true });
  put(level, 'librarychair', xm - 1, zc - 1, 2);
  put(level, 'librarychair', xm + 1, zc - 1, 2);
  lamp(level, xm, zc - 2);
  // Reolene på øyer i vannet: tre ruter gulv under hver, med ryggen mot gangbroen.
  for (const z of ISLANDS) {
    for (let x = wx0 + 3; x + 2 <= wx1 - 2; x += 5) {
      if (Math.abs(x + 1 - xm) < 5) continue;
      fillRect(level, x, z, x + 2, z, TILE.FLOOR);
      put(level, 'librarybookcase', x + 1, z, z < zc ? 2 : 0);
    }
  }
  // Lys langs gangbroen og over øyene; vannet mellom dem er mørkt.
  for (let x = wx0 + 2; x <= wx1; x += 5) lamp(level, x, zc);
  for (const z of ISLANDS) for (let x = wx0 + 4; x <= wx1; x += 10) if (level.tiles[z * level.w + x] === TILE.FLOOR) lamp(level, x, z);
  lightGrid(level, [x0, z0, wx0 - 1, z1], [4, 6], [1, 2]);
  lightGrid(level, [wx1 + 1, z0, x1, z1], [4, 6], [1, 2]);
  level.fog = FOG;
  return level;
}
