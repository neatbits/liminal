// To håndbygde brev-scener i Noclip (gen/noclip-scenes.js), hver med sin sperreting (gateSpot: gen/gate-items.js):
// – nivå 74, det møblerte mørket (brev 74: «The dark here isn't empty. It's furnished.»): et varmt, dampende bad nesten uten lys,
//   og overalt i mørket møbler under hvite laken – en hel stue, spisestoler, klesskap, et piano. Man ser dem først i lykten.
//   Lenestolen ved bassenget er sperretingen: man løfter lakenet.
// – nivå 76, klokka (brev 76: «"Thank you for the peaches." "I rang the bell too."»): en T-banestasjon der det siste toget står på
//   sporet, sperrene mot billetthallen, og billettluka med en ringeklokke på disken. Ved siden av står en tom ferskenboks og en
//   lapp med den runde håndskriften (gen/story-more.js NOTES). Ringer man, svarer en annen klokke langt borte.
// Ren logikk.
import { TILE, LIGHT } from '../core/level.js';
import { fillRect } from './util.js';
import { hall, lightGrid, put, lamp } from './scene-kit.js';

export const SHEETS = {
  SIZE: [62, 32],
  HEIGHT: 3.0,
  POOL: [24, 12, 37, 18], // det grunne, varme bassenget midt i
  DEPTH: 6,
  BRIGHT: 0.72,
  // Ekte møbelmodeller gruppert rundt i det mørke, dampende badet («The dark here isn't empty. It's furnished.»).
  FURNITURE: [
    // Stuekrok (NV)
    ['classicsofa', 15, 5, 0], ['classictable', 15, 7, 0], ['classicarmchair', 12, 7, 3], ['classicarmchair', 18, 7, 1],
    ['nightstand', 20, 4, 0], ['tablelamp', 20, 4, 0], ['pottedtree', 11, 4, 0],
    // Spisegruppe (SV)
    ['table', 13, 24, 0], ['vase', 13, 24, 0],
    ['woodenchair', 12, 23, 0], ['woodenchair', 14, 23, 0], ['woodenchair', 12, 25, 2], ['woodenchair', 14, 25, 2],
    // Bokhyller og skrivebord langs nordveggen
    ['bookshelf', 27, 1, 0], ['bookshelf', 30, 1, 0], ['bookshelf', 33, 1, 0],
    ['desk2', 37, 2, 0], ['desklamp', 37, 2, 0], ['officechair', 37, 3, 2],
    // Stue-/TV-benk sør for bassenget
    ['tvbench', 30, 21, 2], ['tv', 30, 21, 2], ['boombox', 33, 22, 2], ['woodenchair', 28, 22, 1],
    // Sørøstlig salong
    ['sofa', 44, 26, 2], ['table', 44, 24, 0], ['classicarmchair', 41, 24, 3], ['tubchair', 47, 24, 1],
    ['nightstand', 47, 27, 0], ['tablelamp', 47, 27, 0], ['woodenchair', 40, 28, 2],
    // Nordøstlig soveromshjørne og planter
    ['double_bed', 50, 2, 0], ['nightstand', 48, 1, 0], ['alarmclock', 48, 1, 0],
    ['tubchair', 46, 6, 1], ['woodenchair', 43, 8, 2], ['pottedtree', 22, 28, 1],
  ],
  GATE: ['classicarmchair', 31, 10, 0], // ved bassenget, vendt mot vannet
};

/** 74: badet med det grunne bassenget, og møblene under laken rundt i mørket. */
export function sheetsLevel(rand, name, { margin = 8 } = {}) {
  const { SIZE, HEIGHT, POOL: [px0, pz0, px1, pz1], DEPTH, BRIGHT, FURNITURE, GATE } = SHEETS;
  const { level, x0, x1, z0, z1 } = hall('pool', SIZE, HEIGHT, name, margin);
  fillRect(level, px0, pz0, px1, pz1, TILE.WATER);
  for (let z = pz0; z <= pz1; z++) for (let x = px0; x <= px1; x++) level.depths[z * level.w + x] = DEPTH;
  for (const [id, x, z, rot] of FURNITURE) put(level, id, x, z, rot);
  const [id, x, z, rot] = GATE;
  put(level, id, x, z, rot, { gateSpot: true });
  // Nesten mørkt: ved inngangen, over bassenget, ved utgangen – og ett som blinker borte ved stua.
  const zc = Math.floor((z0 + z1) / 2);
  lamp(level, x0 + 1, zc);
  lamp(level, Math.floor((px0 + px1) / 2), Math.floor((pz0 + pz1) / 2));
  lamp(level, x1 - 1, zc);
  lamp(level, 15, 7, LIGHT.FLICKER);
  level.bright = BRIGHT;
  return level;
}

export const BELL = { SIZE: [66, 34], HEIGHT: 3.6, TRACK: 3, EDGE: 5, PILLARS: 10, GATES: 14, BOOTH: [30, 22, 36, 26] };

/** 76: perrongen med toget, sperrene og billetthallen med luka og klokka. */
export function bellLevel(rand, name, { margin = 8 } = {}) {
  const { SIZE, HEIGHT, TRACK, EDGE, PILLARS, GATES, BOOTH: [bx0, bz0, bx1, bz1] } = BELL;
  const { level, x0, x1, z0, z1 } = hall('subway', SIZE, HEIGHT, name, margin);
  level.seamBand = [GATES + 2, level.h - 3]; // gangene inn og ut kommer i billetthallen, ikke ut på sporet (gen/zones.js addSeams)
  // Sporet og toget inntil nordveggen (ingen smal stripe bak toget: gen/passage.js tok det bort), perrongkanten, benker og søyler.
  fillRect(level, x0, z0, x1, TRACK - 2, TILE.WALL); // sporet fyller de tre radene ved veggen
  for (let x = x0 + 2; x <= x1 - 2; x += 4) {
    put(level, 'subwaytrack', x, TRACK, 0);
    put(level, 'subwayedge', x, EDGE, 0);
  }
  put(level, 'subwaycar', x0 + 14, TRACK, 0, { lift: 0.08 }); // oppå skinnene (gen/furnish-biomes.js trackbed)
  put(level, 'subwaycar', x0 + 26, TRACK, 0, { lift: 0.08 });
  for (let x = x0 + 4; x <= x1 - 4; x += 6) level.tiles[PILLARS * level.w + x] = TILE.PILLAR;
  for (let x = x0 + 7; x <= x1 - 7; x += 12) put(level, 'indoorbench', x, EDGE + 3, 0);
  // Sperrene: en rad billettsperrer på tvers, med åpninger.
  for (let x = x0 + 4; x <= x1 - 4; x++) if ((x - x0) % 6 > 1) put(level, 'turnstile', x, GATES, 0);
  // Billettluka: en kasse midt i hallen, diskene foran den mot nord med klokka, ferskenboksen og lappen.
  fillRect(level, bx0, bz0, bx1, bz1, TILE.WALL);
  const mid = Math.floor((bx0 + bx1) / 2);
  for (const x of [mid - 2, mid, mid + 2]) put(level, 'counter', x, bz0 - 1, 2);
  put(level, 'deskbell', mid, bz0 - 1, 2, { gateSpot: true });
  put(level, 'peachtin', mid - 2, bz0 - 1, 2);
  put(level, 'note', mid + 2, bz0 - 1, 2, { v: 4 }); // «I rang the bell too.» (gen/story-more.js NOTES)
  put(level, 'cardmachine', bx1 + 1, bz0 + 1, 3);
  put(level, 'cardmachine', bx1 + 1, bz0 + 3, 3);
  lamp(level, mid, bz0 - 1);
  // Lys over perrongen og glissent i hallen.
  for (let x = x0 + 2; x <= x1; x += 5) lamp(level, x, EDGE + 2);
  lightGrid(level, [x0, GATES + 1, x1, z1], [6, 5], [2, 3]);
  return level;
}
