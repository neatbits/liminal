// Tre håndbygde brev-scener i Noclip (gen/noclip-scenes.js), hver med sin sperreting (gateSpot: gen/gate-items.js):
// – nivå 45, den høye i enden av gangen (brev 45: «The tall one stood at the far end of a hotel corridor today, between two closed
//   doors, and let me look at it.»): en hotellgang til en lobby, og fra lobbyen en lang blindgang med ham innerst, mellom to dører.
//   Han er borte når man har sett ham og ser bort (vanish, view3d/tall-one.js). Radioen på bordet i lobbyen er sperretingen.
// – nivå 48, møbelbutikken (brev 48: «A furniture shop in a dead mall … The same layout as ours, but empty»): et dødt kjøpesenter med
//   mørke butikker, og én opplyst: butikken fra begynnelsen, med de samme utstillingene på de samme plassene (gen/store-showroom.js),
//   og lampen med prislappen på disken.
// – nivå 64, skuffen (brev 64: «a room with our kitchen drawer in it. Just the drawer, set into a wall»): en lang, svingete
//   kjellergang, og i en nisje et stykke kjøkkengulv og en kjøkkenskuff i veggen.
// Ren logikk.
import { TILE, LIGHT } from '../core/level.js';
import { FINISH } from '../core/finishes.js';
import { fillRect } from './util.js';
import { SHOWROOM, CARPETS } from './store-showroom.js';
import { hall, lightGrid, put, door, finishRect, lamp } from './scene-kit.js';

// END: der blindgangen slutter. Han er svart: 27 m inn i gangen forsvant han i mørket, så gangen er 16 m og lampen henger over ham.
export const TALL_HALL = { SIZE: [60, 40], HEIGHT: 2.7, A: 7, B: 31, LOBBY: 7, END: 25, DOORS: 3, FOG: 0.5 };

/** 45: gangen inn, lobbyen og blindgangen der den høye står. */
export function tallHallLevel(rand, name, { margin = 8 } = {}) {
  const { SIZE, HEIGHT, A, B, LOBBY, END, DOORS, FOG } = TALL_HALL;
  const { level, x0, x1, z0, z1 } = hall('hotel', SIZE, HEIGHT, name, margin);
  const [cx0, cx1] = [x0 + 4, x1 - 4];
  const lx = cx1 - LOBBY + 1; // lobbyen, mot forhallen i øst
  fillRect(level, cx0, z0, cx1, z1, TILE.WALL);
  fillRect(level, cx0, A - 1, lx, A + 1, TILE.FLOOR); // gangen inn
  fillRect(level, lx, A - 1, cx1, B + 1, TILE.FLOOR); // lobbyen
  fillRect(level, END, B - 1, lx, B + 1, TILE.FLOOR); // blindgangen
  // Lukkede dører på begge sider av begge gangene.
  for (let x = cx0 + 2; x < lx - 1; x += DOORS) {
    put(level, 'walldoor', x, A - 1, 0);
    put(level, 'walldoor', x, A + 1, 2);
  }
  for (let x = END + 3; x < lx - 1; x += DOORS) {
    put(level, 'walldoor', x, B - 1, 0);
    put(level, 'walldoor', x, B + 1, 2);
  }
  // Innerst: den høye mellom to lukkede dører, vendt mot lobbyen, under den siste lampen.
  put(level, 'walldoor', END, B - 1, 0);
  put(level, 'walldoor', END, B + 1, 2);
  put(level, 'tallone', END, B, 3, { vanish: true, story: true });
  for (let x = cx0 + 1; x < lx; x += 4) lamp(level, x, A);
  for (let x = END; x < lx; x += 4) lamp(level, x, B); // den første rett over ham
  // Lobbyen: heisene på vestveggen, lenestoler, og radioen på et bord ved munningen av blindgangen.
  put(level, 'elevator', lx, A + 8, 3);
  put(level, 'elevator', lx, A + 13, 3);
  put(level, 'classicarmchair', cx1, A + 10, 1);
  put(level, 'classicarmchair', cx1, A + 12, 1);
  put(level, 'classictable', cx1 - 1, A + 11, 1);
  put(level, 'pottedpalm', cx1 - 1, A + 2, 0);
  put(level, 'sidetable', lx + 1, B - 3, 1);
  put(level, 'radio', lx + 1, B - 3, 1, { gateSpot: true, off: true });
  lightGrid(level, [lx, A - 1, cx1, B + 1], [4, 5], [1, 2]);
  lightGrid(level, [x0, z0, cx0 - 1, z1], [4, 6], [1, 2]);
  lightGrid(level, [cx1 + 1, z0, x1, z1], [4, 6], [1, 2]);
  level.fog = FOG;
  return level;
}

// BRIGHT: lysstyrken (level.bright) – det varme tåkelyset fra stemningen gjorde den opplyste butikken hvit.
export const SHOWROOM_MALL = { SIZE: [64, 36], HEIGHT: 4.0, SHOP: 3.2, FRONT: 2.1, UNITS: 4, WALK: [12, 18], BRIGHT: 0.7 };

/** 48: promenaden i det døde kjøpesenteret, mørke butikker i nord og møbelbutikken i sør. */
export function showroomLevel(rand, name, { margin = 8 } = {}) {
  const { SIZE, HEIGHT, SHOP, FRONT, UNITS, WALK: [wz0, wz1], BRIGHT } = SHOWROOM_MALL;
  const { level, x0, x1, z0, z1 } = hall('mall', SIZE, HEIGHT, name, margin);
  level.seamBand = [wz0, wz1 + 1]; // gangene inn og ut kommer på promenaden (gen/zones.js addSeams)
  const [cx0, cx1] = [x0 + 4, x1 - 4];
  fillRect(level, cx0, z0, cx1, wz0 - 1, TILE.WALL);
  fillRect(level, cx0, wz1 + 1, cx1, z1, TILE.WALL);
  // De mørke butikkene i nord: tomme hyller, en åpning mot promenaden, ingen lys.
  const unit = Math.floor((cx1 - cx0) / UNITS);
  for (let k = 0; k < UNITS; k++) {
    const ux = cx0 + k * unit + 1;
    fillRect(level, ux, z0 + 1, ux + unit - 2, wz0 - 2, TILE.FLOOR);
    fillRect(level, ux + 3, wz0 - 1, ux + 5, wz0 - 1, TILE.FLOOR);
    for (let x = ux + 1; x < ux + unit - 2; x += 2) put(level, k % 2 ? 'gondola' : 'metalshelf', x, z0 + 1, 0);
  }
  // Møbelbutikken: butikkens utstillinger (gen/store-showroom.js) flyttet hit, med vinduene mot promenaden.
  const [sx, sz] = [cx0 + 2, wz1 + 1]; // butikkens (0, 0)
  fillRect(level, sx + 1, sz, sx + 32, Math.min(z1, sz + 15), TILE.FLOOR);
  for (let z = sz; z <= Math.min(z1, sz + 15); z++) for (let x = sx + 1; x <= sx + 32; x++) level.ceilings[z * level.w + x] = (z === sz ? FRONT : SHOP) * 10;
  for (const r of CARPETS) finishRect(level, sx + r.x0, sz + r.z0, sx + r.x1, sz + r.z1, FINISH.TILES);
  for (const [id, x, z, rot] of SHOWROOM) {
    if (id === 'cashier' || id === 'register') continue; // tom: ingen bak kassen
    put(level, id, sx + x, sz + z, rot);
  }
  // Lampen hun ville ha, fortsatt på disken (der butikkens leselampe står), med prislappen (gen/story-more.js dressGate).
  put(level, 'tablelamp', sx + 30, sz + 5, 2, { gateSpot: true });
  // Varehus-takhøyttaler inne i kopi-butikken («Home and Home will be closing in five minutes…»).
  put(level, 'speaker', sx + 22, sz + 5, 0, { speak: 'pa_closing' });
  // Glassfronten mot promenaden, med døråpningen midt på.
  const mid = sx + 16;
  for (let x = sx + 2; x + 1 <= sx + 31; x += 3) if (Math.abs(x - mid) > 3) put(level, 'glasswall', x, sz, 0);
  lightGrid(level, [sx + 1, sz + 1, sx + 32, z1], [4, 4], [1, 1]);
  level.bright = BRIGHT;
  // Promenaden: benker, palmer, senterkart og telefonkiosk, glissent lys der halvparten ikke virker.
  const zc = Math.floor((wz0 + wz1) / 2);
  put(level, 'malldirectory', x0 + 4, wz0 + 1, 0);
  put(level, 'payphone', x1 - 5, wz0 + 1, 0);
  for (let x = x0 + 6; x <= x1 - 6; x += 10) {
    put(level, 'mallbench', x, zc, 0);
    put(level, 'pottedpalm', x + 4, zc, 0);
  }
  for (let x = x0 + 2, n = 0; x <= x1; x += 6, n++) lamp(level, x, n % 2 ? wz0 + 1 : wz1 - 1, n % 3 === 1 ? LIGHT.BROKEN : LIGHT.ON);
  return level;
}

export const DRAWER = { SIZE: [64, 26], HEIGHT: 2.6, W: 3 };

/** 64: kjellergangen i fem strekk, fyrrommet, et lager, og nisjen med kjøkkenskuffen. */
export function drawerLevel(rand, name, { margin = 8 } = {}) {
  const { SIZE, HEIGHT } = DRAWER;
  const { level, x0, x1, z0, z1 } = hall('basement', SIZE, HEIGHT, name, margin);
  const [cx0, cx1] = [x0 + 4, x1 - 4];
  fillRect(level, cx0, z0, cx1, z1, TILE.WALL);
  // Gangen: inn i midten, opp mot nord, langs nordsiden, ned igjen og ut mot øst. [x0, z0, x1, z1] for hvert strekk.
  const legs = [[cx0, 11, 25, 13], [23, 4, 25, 13], [23, 4, 41, 6], [39, 4, 41, 19], [39, 17, cx1, 19]];
  for (const [a, b, c, d] of legs) fillRect(level, a, b, c, d, TILE.FLOOR);
  // Fyrrommet sør for gangen inn, og et lite lager nord for strekket langs nordsiden.
  fillRect(level, 14, 16, 21, 22, TILE.FLOOR);
  door(level, 17, 14);
  fillRect(level, 17, 15, 17, 15, TILE.FLOOR);
  for (const [x, z] of [[15, 18], [18, 18], [15, 21]]) put(level, 'boiler', x, z, 0);
  put(level, 'metalshelf', 21, 22, 2);
  fillRect(level, 27, 1, 36, 2, TILE.FLOOR);
  door(level, 31, 3);
  for (let x = 28; x <= 35; x += 2) put(level, 'metalshelf', x, 1, 0);
  // Nisjen: tre ruter kjøkkengulv (fliser) inn fra gangen, skuffen i veggen innerst og ett varmt lys over.
  fillRect(level, 30, 7, 32, 7, TILE.FLOOR);
  finishRect(level, 30, 5, 32, 7, FINISH.TILES);
  put(level, 'walldrawer', 31, 7, 2, { gateSpot: true, story: true });
  lamp(level, 31, 7);
  // Ting i gangen, og lys langs midtlinjen: noen blinker, noen er gått.
  put(level, 'mopbucket', 24, 10, 0);
  put(level, 'fusebox', 39, 12, 3);
  put(level, 'extinguisher', 20, 11, 0);
  put(level, 'floorvent', 36, 5, 0);
  const lights = [[14, 12], [19, 12], [24, 8], [27, 5], [36, 5], [40, 9], [40, 14], [44, 18], [49, 18], [17, 19]];
  lights.forEach(([x, z], k) => lamp(level, x, z, k % 4 === 1 ? LIGHT.FLICKER : k % 4 === 3 ? LIGHT.BROKEN : LIGHT.ON));
  lightGrid(level, [x0, z0, cx0 - 1, z1], [4, 6], [1, 2]);
  lightGrid(level, [cx1 + 1, z0, x1, z1], [4, 6], [1, 2]);
  return level;
}
