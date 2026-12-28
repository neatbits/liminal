// Nivå 98 i Noclip, loungen på toppen (brev 98): baren og salongen i øverste etasje av et hotelltårn i betongbyen, en lørdag kveld
// etter at alle har gått. Det meste av lyset er slukket – bare den østre enden, ved resepsjonen, står på, en lampe blafrer midt i
// rommet, og i den mørke enden står en bordlampe tent. Sørsiden er åpen ut mot en takterrasse på taket av en lavere fløy, med
// solsenger, trær i krukker og en bærbar maskin som noen har glemt på en krakk. Rundt
// står tårnene med tente vinduer, røde varsellys på takene og gatene langt nede (world/flight-city.js, level.flight uten fly);
// døgnet gir natta (gen/noclip-sky.js). Terrassen fører bort til salen i øst med gangen ut. Ren logikk.
import { LIGHT } from '../core/level.js';
import { FINISH } from '../core/finishes.js';
import { airLevel, room, opening, deck, put, each, towerUnder, KIT } from './city-kit.js';

export const PENTHOUSE = Object.freeze({
  W: 96, H: 64,
  FLOOR: 20, // dm: kontoret, terrassen og salen, i høyde med gangene (gen/city-levels.js)
  ROOF: 50, // dm: taket i kontoret og salen
  OFFICE: [7, 6, 58, 34], // x0 = gangens ende; sørsiden er åpen mot terrassen
  TERRACE: [8, 35, 72, 43],
  EAST: [73, 18, 88, 46],
  LIT_FROM: 44, // kontorlampene står på øst for denne kolonnen
  BAND: [22, 32],
});

const m = (dm) => dm / 10;

/** Tårnene rundt: to rett sør for terrassen over en kløft, ett høyt i øst bak salen, og fløyen under terrassen. */
function city(blocks) {
  const near = [[14, KIT.GROUND, 62, 36, 40, 80, 0], [50, KIT.GROUND, 68, 70, 18, 88, 0], [92, KIT.GROUND, -6, 112, 70, 30, 0]];
  blocks.push(...near, towerUnder(PENTHOUSE.TERRACE));
  return near.map(([x0, , z0, x1, , z1]) => [x0, z0, x1, z1]);
}

/** 98: loungen på toppen av tårnet, og terrassen, om natta. */
export function penthouseLevel(rand, name) {
  const { W, H, FLOOR, ROOF, OFFICE, TERRACE, EAST, LIT_FROM } = PENTHOUSE;
  const level = airLevel('hotel', [W, H], m(ROOF), name); // hotelltemaet (gen/noclip-plan.js)
  room(level, OFFICE, { floor: FLOOR, ceil: ROOF, step: 6, open: 'S' });
  // Lørdag kveld: bare den østre enden har lys, og raden langs terrassen; én lampe midt i rommet blafrer.
  each(level, OFFICE, (x, z, i) => { if (level.lights[i] && x < LIT_FROM && z < OFFICE[3] - 6) level.lights[i] = LIGHT.NONE; });
  level.lights[(OFFICE[1] + 15) * W + OFFICE[0] + 27] = LIGHT.FLICKER;
  room(level, EAST, { floor: FLOOR, ceil: ROOF, step: 6 });
  deck(level, TERRACE, FLOOR);
  each(level, TERRACE, (x, z, i) => { level.finish[i] = FINISH.TILES; }); // fliser ute, ikke hotellteppet
  opening(level, [EAST[0], TERRACE[1] + 1, EAST[0], TERRACE[3] - 1], FLOOR, ROOF);
  const blocks = [];
  const towers = city(blocks);
  furnish(level);
  level.fog = 0.18; // hotelltemaets tåke er tett (0,07): omtrent som betongsalene ute
  level.bright = 1.1;
  level.scene = 'city-penthouse'; // håndbygd: stemningen og spesialrommene endrer det ikke (gen/zones.js)
  level.seamBand = PENTHOUSE.BAND;
  level.flight = {
    floor: m(FLOOR), roof: m(ROOF), ground: KIT.GROUND, halls: [OFFICE, EAST], blocks, keep: [TERRACE, ...towers],
  };
  level.spawn = { x: OFFICE[0] + 1.5, z: (PENTHOUSE.BAND[0] + PENTHOUSE.BAND[1]) / 2, a: -Math.PI / 2 };
  void rand;
  return level;
}

/** Salongen: grupper av lenestoler rundt bord, sofaer, kafébord mot terrassen og resepsjonen; ute solsengene, trærne og maskinen. */
function furnish(level) {
  const [ox0, oz0, ox1, oz1] = PENTHOUSE.OFFICE;
  const [tx0, tz0, tx1, tz1] = PENTHOUSE.TERRACE;
  // Lenestoler to og to rundt et bord på et teppe, i rader; noen stoler er dratt ut.
  for (let x = ox0 + 7, k = 0; x <= ox1 - 12; x += 8) {
    for (let z = oz0 + 4; z <= oz1 - 12; z += 8, k++) {
      put(level, 'rug', x, z, 0);
      put(level, 'classictable', x, z, 0);
      put(level, k % 3 ? 'classicarmchair' : 'tubchair', x, z - 1, 0);
      put(level, k % 4 ? 'classicarmchair' : 'plaidarmchair', x, z + 1, 2);
    }
  }
  // Kafébordene langs terrassen.
  for (let x = ox0 + 5; x <= ox1 - 8; x += 6) {
    put(level, 'cafetable', x, oz1 - 3, 0);
    put(level, 'cafechair', x - 1, oz1 - 3, 1);
    put(level, 'cafechair', x + 1, oz1 - 3, 3);
  }
  // Den ene bordlampa som fortsatt står på, i den mørke enden.
  put(level, 'sidetable', ox0 + 3, oz0 + 2, 0);
  put(level, 'tablelamplit', ox0 + 3, oz0 + 2, 0);
  put(level, 'sofa', ox0 + 3, oz0 + 4, 2);
  // Resepsjonen og salongen i den opplyste enden.
  put(level, 'receptiondesk', ox1 - 3, oz0 + 3, 2);
  put(level, 'luggagecart', ox1 - 1, oz0 + 7, 0);
  put(level, 'sofa', ox1 - 5, oz0 + 12, 0);
  put(level, 'sofa', ox1 - 5, oz0 + 16, 2);
  put(level, 'limenboard', ox1 - 5, oz0 + 14, 0); // brettspillet LIMEN i den opplyste loungen på toppen av tårnet
  put(level, 'bookshelf', ox1, oz0 + 20, 3);
  put(level, 'clock', ox0 + 12, oz0, 0);
  for (const [x, z] of [[ox0 + 1, oz1 - 1], [ox1, oz0 + 9], [ox1 - 8, oz1 - 1], [ox0 + 20, oz0 + 1]]) put(level, 'pottedtree', x, z, 0);
  // Terrassen.
  for (let x = tx0 + 6, k = 0; x <= tx1 - 6; x += 7, k++) {
    put(level, k % 2 ? 'pottedtree' : 'snowlamp', x, tz1, 0);
  }
  for (const x of [tx0 + 12, tx0 + 15, tx0 + 18]) put(level, 'deckchair', x, tz1 - 2, 0);
  put(level, 'stool', tx0 + 21, tz1 - 2, 0);
  put(level, 'laptop', tx0 + 21, tz1 - 2, 0);
  put(level, 'gardenbench', tx0 + 34, tz1 - 1, 0);
  put(level, 'gardenbench', tx0 + 44, tz1 - 1, 0);
  put(level, 'pottedplant', tx1, tz0, 0);
  const [ex0, ez0, ex1, ez1] = PENTHOUSE.EAST;
  put(level, 'elevator', ((ex0 + ex1) >> 1) - 2, ez0 + 1, 0);
  put(level, 'elevator', ((ex0 + ex1) >> 1) + 2, ez0 + 1, 0);
  put(level, 'pottedplant', ex1 - 1, ez1 - 1, 0);
  put(level, 'gardenbench', ex1 - 3, ez1 - 1, 0);
}
