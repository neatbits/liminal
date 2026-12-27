// Nivå 2 i Noclip, det samme rommet (brev 2: «Every room is the same room wearing a different coat.»): en rekke like rom etter
// hverandre, dør i dør på én linje, så man ser gjennom alle sammen fra inngangen. Hvert rom er det samme rommet – samme størrelse,
// samme dører, samme lys, den samme klokken på samme vegg – med en annen frakk: et kontor, et klasserom, en stue, en lesesal, et
// venterom. Bordet, stolen, lampen, planten og tingen i hjørnet står på de samme plassene i alle. Det siste rommet er en kasse
// (brevet: «Ask for June at the tills»), og kassaapparatet er nivåets sperreting (gen/gate-items.js). Ren logikk.
import { TILE } from '../core/level.js';
import { FINISH } from '../core/finishes.js';
import { fillRect } from './util.js';
import { dressLobby } from './lobby-dress.js';
import { hall, lightGrid, put, door, finishRect, lamp } from './scene-kit.js';

export const COATS = {
  SIZE: [70, 26],
  HEIGHT: 2.7,
  ROOM: 6, // ruter innvendig i x (rommene er like)
  DEEP: 3, // ruter fra midtlinjen til nord- og sørveggen innvendig (7 dype)
  FOG: 0.55, // ganget med temaets og stemningens tåke: man skal se gjennom alle dørene
  // Frakkene, i den rekkefølgen man går gjennom dem. Plassene er de samme i alle rommene (slots i coatsLevel). Små planter: de store
  // i hjørnet laget en trang lomme, og gangene (gen/zones.js openPassages) tok dem bort.
  ROOMS: [
    { table: 'desk', chair: 'officechair', lamp: 'desklamp', plant: 'pothos', corner: 'filecabinet' },
    { table: 'desk2', chair: 'woodenchair', lamp: null, plant: 'slimplant', corner: 'schoolcabinet' },
    { table: 'classictable', chair: 'woodenchair', lamp: 'homelamp', plant: 'leafyplant', corner: 'plaidarmchair' },
    { table: 'librarytable', chair: 'librarychair', lamp: 'bankerslamp', plant: 'palmplant', corner: 'smallbookshelf' },
    { table: 'moderndesk', chair: 'foldingchair', lamp: 'tablelamp', plant: 'slimplant', corner: 'wheelchair', finish: FINISH.TILES },
    { table: 'counter', chair: 'stool', lamp: 'register', plant: 'pothos', corner: 'cardboxbig', finish: FINISH.TILES, till: true },
  ],
};

export function coatsLevel(rand, name, { margin = 8 } = {}) {
  const { SIZE, HEIGHT, ROOM, DEEP, ROOMS, FOG } = COATS;
  const { level, x0, x1, z0, z1 } = hall('office', SIZE, HEIGHT, name, margin);
  const zc = Math.floor((z0 + z1) / 2);
  const step = ROOM + 1;
  const span = ROOMS.length * step; // fra den første veggen til den siste
  const rx0 = x0 + Math.floor((x1 - x0 + 1 - span - 1) / 2);
  const rx1 = rx0 + span;
  // Massivt rundt rekken av rom; rommene graves ut, med dør i hver vegg på midtlinjen (den første og den siste mot forhallene).
  fillRect(level, rx0, z0, rx1, z1, TILE.WALL);
  ROOMS.forEach((coat, k) => {
    const wx = rx0 + k * step;
    fillRect(level, wx + 1, zc - DEEP, wx + ROOM, zc + DEEP, TILE.FLOOR);
    if (coat.finish) finishRect(level, wx + 1, zc - DEEP, wx + ROOM, zc + DEEP, coat.finish);
    // De samme plassene i alle rommene: bordet mot nordveggen med lampen på, stolen foran, klokken midt på sørveggen, planten
    // og tingen i hvert sitt hjørne mot sør. Lyset midt i taket.
    const mid = wx + Math.ceil(ROOM / 2);
    put(level, coat.table, mid, zc - DEEP, 0);
    if (coat.lamp) put(level, coat.lamp, mid, zc - DEEP, coat.till ? 0 : 2, coat.till ? { gateSpot: true } : {});
    put(level, coat.chair, mid, zc - DEEP + 1, 2);
    put(level, 'clock', mid, zc + DEEP, 2);
    put(level, coat.plant, wx + ROOM, zc + DEEP, 0);
    put(level, coat.corner, wx + 1, zc + DEEP, 2);
    lamp(level, mid, zc);
  });
  for (let k = 0; k <= ROOMS.length; k++) door(level, rx0 + k * step, zc);
  // Forhallene i hver ende, der gangene inn og ut kommer (i hvilken som helst rad).
  lightGrid(level, [x0, z0, rx0 - 1, z1], [4, 5], [1, 2]);
  lightGrid(level, [rx1 + 1, z0, x1, z1], [4, 5], [1, 2]);
  dressLobby(level, { inner: rx0 - 1, outer: x0, z0, z1, side: 1 });
  dressLobby(level, { inner: rx1 + 1, outer: x1, z0, z1, side: 3 });
  level.fog = FOG;
  return level;
}
