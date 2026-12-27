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
import { hall, lightGrid, windowRow, put, fit, door, lamp, slab } from './scene-kit.js';

export const SONG = { SIZE: [64, 34], HEIGHT: 4.4, STAFF: 6, ROOM: 15, ROWS: [12, 18, 24], GAP: 8, MUSIC: 1 };

/** 9: 90-talls neonlyst spillehall med premiedisk, kafékrok, søyler, flipperspill-nisje og personalrommet bak veggen. */
export function songLevel(rand, name, { margin = 8 } = {}) {
  const { SIZE, HEIGHT, STAFF, ROOM, ROWS, GAP, MUSIC } = SONG;
  const { level, x0, x1, z0, z1 } = hall('arcade', SIZE, HEIGHT, name, margin);
  level.seamBand = [z0 + STAFF + 4, level.h - 4]; // gangene inn og ut kommer i hallen, ikke gjennom personalrommet
  const wall = z0 + STAFF;
  const [sx0, sx1] = [x1 - ROOM - 2, x1 - 2];
  fillRect(level, x0, z0, x1, wall, TILE.WALL);
  // Personalrommet bak bakveggen (lavere tak 3,0 m) og premie-/teknikknisje i nordvest.
  slab(level, sx0, z0, sx1, wall - 1, TILE.FLOOR, 0, 30);
  const dx = sx0 + 2;
  door(level, dx, wall, DOOR.CLOSED); // døren inn er lukket: sangen høres dempet gjennom den
  fit(level, 'exitsign', dx + 1, wall + 1, 0);
  // Personalrommet: skap, oppslagstavle, klokke, bord med kassettspiller, kjøleskap, kaffedisk, sofa og delekasser.
  for (let x = sx0 + 4; x <= sx1 - 2; x += 2) fit(level, 'schoolcabinet', x, z0, 0);
  fit(level, 'corkboard', sx0 + 1, z0, 0);
  fit(level, 'clock', sx1, z0 + 1, 1);
  const mid = Math.floor((z0 + wall - 1) / 2) + 1;
  const tx = sx0 + 8;
  put(level, 'table', tx, mid, 0);
  const box = put(level, 'boombox', tx, mid, 0, { gateSpot: true });
  fit(level, 'woodenchair', tx - 1, mid + 1, 2);
  fit(level, 'woodenchair', tx + 1, mid - 1, 0);
  fit(level, 'sofa', sx0 + 1, wall - 2, 3);
  fit(level, 'minifridge', sx1, wall - 1, 1);
  if (fit(level, 'counter', sx1 - 2, wall - 1, 2)) fit(level, 'coffeebrewer', sx1 - 2, wall - 1, 2);
  fit(level, 'cardbox', sx0 + 1, z0 + 1, 0);
  fit(level, 'cardboxbig', sx1, z0 + 2, 0);
  lamp(level, tx, mid, LIGHT.FLICKER);
  level.soundSpots = [{ kind: 'mallmuzak', x: box.x + 0.5, y: 1.1, z: box.z + 0.5, level: MUSIC, hush: true }];

  // Hevet midtfelt i taket (5,4 m) + søyler som deler spillehallen i lune soner.
  slab(level, x0 + 9, wall + 4, x1 - 9, z1 - 4, TILE.FLOOR, 0, 54);
  for (const px of [x0 + 10, x0 + 22, x0 + 34, x1 - 10]) {
    for (const pz of [wall + 3, z1 - 3]) level.tiles[pz * level.w + px] = TILE.PILLAR;
  }

  // Premie- og billettdisk langs nordveggen vest for personalrommet: glødende premievegger bak disken, popkorn, kloautomater og brus.
  for (let x = x0 + 5; x <= x0 + 9; x += 2) {
    fit(level, 'prizewall', x, wall + 1, 0, { v: (x >> 1) % 2 });
    if (fit(level, 'counter', x, wall + 3, 0) && x === x0 + 7) fit(level, 'register', x, wall + 3, 0);
  }
  fit(level, 'popcorn', x0 + 12, wall + 1, 0);
  fit(level, 'soda', x0 + 14, wall + 1, 0);
  fit(level, 'soda', x0 + 16, wall + 1, 0);
  for (let x = x0 + 22; x <= sx0 - 3; x += 2) fit(level, 'clawmachine', x, wall + 1, 0);
  fit(level, 'pottedpalm', x0 + 3, wall + 1, 0);
  fit(level, 'pottedpalm', sx0 - 1, wall + 1, 0);
  fit(level, 'tokenmachine', x0 + 2, wall + 5, 3);
  fit(level, 'tokenmachine', x0 + 2, z1 - 5, 3);

  // Kafé- og sittekrok langs sørvestveggen: båser, airhockey, TV og søppelbøtte.
  for (let x = x0 + 5; x <= x0 + 15; x += 5) fit(level, 'dinerset', x, z1 - 1, 2);
  fit(level, 'airhockey', x0 + 11, z1 - 6, 0);
  fit(level, 'airhockey', x0 + 18, z1 - 6, 0);
  fit(level, 'tvbench', x0 + 20, z1, 2);
  fit(level, 'tv', x0 + 20, z1, 2);
  fit(level, 'watercooler', x0 + 23, z1, 2);
  fit(level, 'trashcan', x0 + 25, z1, 2);

  // Arkaderadene: rygg mot rygg med tverrganger, ispedd kloautomater, kulebaner og flipperspill langs sørøstveggen.
  ROWS.forEach((z, r) => {
    for (let x = x0 + 6; x <= x1 - 6; x++) {
      if ((x - x0 + r * 3) % GAP === 0) continue;
      if (r === 0 && x < x0 + 16) continue; // åpent foran premiedisken
      if (r === 2 && x < x0 + 20) continue; // åpent ved kafékroken
      const id = (x + r) % 8 === 3 ? 'clawmachine' : 'arcade2';
      fit(level, id, x, z, 2);
      fit(level, id === 'clawmachine' ? 'arcade2' : id, x, z + 1, 0);
    }
  });
  for (let x = x0 + 27, n = 0; x <= x1 - 6; x += 3, n++) {
    fit(level, n % 3 === 1 ? 'skeeball' : 'pinball', x, z1, 2, { v: n % 4 });
  }
  for (let x = sx0 + 5, n = 0; x <= x1 - 3; x += 2, n++) fit(level, 'skeeball', x, wall + 1, 0, { v: n % 4 });

  // Neonringer i taket og neonskilt/-bølger langs veggene (som i de andre arkadehallene, gen/arcade-halls.js).
  for (let x = x0 + 7, n = 0; x <= x1 - 5; x += 7, n++) {
    fit(level, 'neonring', x, 15, 0, { v: n % 4 });
    fit(level, 'neonring', x, 21, 0, { v: (n + 2) % 4 });
    if (x > x0 + 10 && x < x1 - 8) fit(level, 'neonring', x, wall + 3, 0, { v: (n + 1) % 4 });
  }
  for (let x = x0 + 4, n = 0; x <= x1 - 3; x += 7, n++) {
    fit(level, n % 3 === 0 ? 'neonsign' : 'neonwave', x, wall + 1, 0, { v: n % 4 });
    fit(level, n % 3 === 1 ? 'neonsign' : 'neonwave', x + 3, z1, 2, { v: (n + 2) % 4 });
  }

  // Neonlys-glød (rosa, teal, lilla, blå) langs alle fire vegger – lyset kommer fra maskinene og neonet, ikke hvite taklamper.
  const neon = [1, 2, 5, 4];
  for (let x = x0; x <= x1; x++) {
    const col = neon[Math.floor((x - x0) / 8) % neon.length];
    if (level.tiles[wall * level.w + x] === TILE.WALL) level.leds[wall * level.w + x] = col;
    if (level.tiles[(z1 + 1) * level.w + x] === TILE.WALL) level.leds[(z1 + 1) * level.w + x] = neon[(Math.floor((x - x0) / 8) + 2) % neon.length];
  }
  for (let z = wall + 1; z <= z1; z++) {
    const col = neon[Math.floor((z - wall) / 6) % neon.length];
    if (level.tiles[z * level.w + (x0 - 1)] === TILE.WALL) level.leds[z * level.w + (x0 - 1)] = col;
    if (level.tiles[z * level.w + (x1 + 1)] === TILE.WALL) level.leds[z * level.w + (x1 + 1)] = neon[(Math.floor((z - wall) / 6) + 2) % neon.length];
  }
  lamp(level, x0 + 2, 16);
  lamp(level, x1 - 2, 16);
  level.fog = 0.24;
  level.bright = 1.75;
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
      put(level, 'pupildesk', cx, z, 3);
      put(level, 'pupilchair', cx - 1, z, 3, { off: [0.3, 0] });
    }
  }
  for (let z = Math.min(zEdge, zEdge + dir * 8); z <= Math.max(zEdge, zEdge + dir * 8); z += 4) lamp(level, wx + 5, z);
  // Kartet og plakaten foran, og tegningene og knaggrekka på bakveggen – like i alle rommene.
  fit(level, 'worldmap', east, zm + dir * 3, 1);
  if (!last) fit(level, 'paperrow', wx + 1, zm + dir * 2, 3, { v: 0 });
  fit(level, 'coatpegs', wx + 1, zm - dir * 2, 3);
  fit(level, 'classposter', wx + 1, zm, 3, { v: dir > 0 ? 0 : 1 });
  if (!last) return;
  // Bakerst: én stol dratt ut og snudd (brevet: «I sat in the back row»), og oppslagstavla på bakveggen bak den.
  const back = level.objects.filter((o) => o.id === 'pupilchair' && o.x === wx + 2).sort((a, b) => Math.abs(a.z - zm) - Math.abs(b.z - zm))[0];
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
