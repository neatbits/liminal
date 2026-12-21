// Nivå 85 i Noclip, retro-kontoret med takterrasse i sen skumring (office:retro): et detaljert 80-talls
// kontorlandskap (arbeidspulter med gamle PC-er, sjefskontor, møtebord og sofakrok) høyt oppe i et tårn som
// åpner seg ut mot en to-nivås utendørs betongterrasse med pergola-bjelker, et grunt speilbasseng, innebygde
// plantekasser med palmer, kafébord og vid skumringsutsikt over tårnene og kjøletårnene. Ren logikk.
import { TILE, LIGHT } from '../core/level.js';
import { FINISH } from '../core/finishes.js';
import { OPEN } from '../core/sky-cells.js';
import { airLevel, room, opening, deck, each, put, towerUnder, KIT } from './city-kit.js';

export const SKYWALK = Object.freeze({
  W: 96, H: 60,
  FLOOR: 20, // dm (2,0 m): kontoret og øvre terrasse
  LOWER: 18, // dm (1,8 m): nedre utkikks-promenade langs kanten
  ROOF: 52, // dm
  OFFICE: [7, 10, 52, 34], // åpen mot terrassen i sør
  TERRACE: [10, 35, 76, 46], // to-nivås utendørs betongterrasse i sør
  POOL: [24, 42, 42, 44], // grunt, mørkt speilbasseng langs terrassekanten
  EAST: [77, 18, 88, 46], // østre hall med gangen ut
  BAND: [22, 30],
});

const m = (dm) => dm / 10;

function city(blocks) {
  const { OFFICE, TERRACE, EAST, W } = SKYWALK;
  const roof = m(SKYWALK.ROOF) + 0.4;
  blocks.push(towerUnder(TERRACE));
  // Tårnkroppene som reiser seg rett over kontorfløyen og østre heishall!
  blocks.push(
    [0, roof, OFFICE[1] - 0.2, OFFICE[2] + 1.2, 68, OFFICE[3] + 1.2, 0],
    [EAST[0] - 0.2, roof, EAST[1] - 0.2, W, 74, EAST[3] + 1.2, 0],
  );
  // Brutalistisk betong-pergola (overliggere og tverrbjelker oppå) over den indre delen av terrassen.
  const pergY = m(SKYWALK.FLOOR) + 3.4;
  blocks.push([12, pergY, 39.2, 74, pergY + 0.3, 39.6, 2]);
  for (let x = 14; x <= 72; x += 6) {
    blocks.push([x - 0.14, pergY + 0.3, 34.8, x + 0.14, pergY + 0.56, 39.6, 2]);
    if ((x - 14) % 12 === 0) blocks.push([x - 0.18, m(SKYWALK.FLOOR), 39.2, x + 0.18, pergY, 39.6, 2]);
  }
  // Lave betong-plantekasser langs kanten av terrassen.
  for (const [px0, px1] of [[13, 21], [46, 54], [61, 69]]) {
    blocks.push([px0, 1.8, 45.2, px1, 2.55, 46.1, 2]);
  }
  // Omkringliggende tårn over kløften i sør og nord + en kryssende himmelbro i skumringen.
  const near = [
    [16, KIT.GROUND, 60, 40, 62, 84, 0],
    [48, KIT.GROUND, 62, 74, 52, 86, 0],
    [60, KIT.GROUND, -18, 84, 70, 8, 0],
  ];
  blocks.push(...near, [38, 18, 66, 50, 20.8, 70, 2]);
  return near.map(([x0, , z0, x1, , z1]) => [x0, z0, x1, z1]);
}

function furnish(level) {
  const { OFFICE, TERRACE, EAST } = SKYWALK;
  // 80-talls arbeidsstasjoner med gamle PC-skjermer og bordlamper.
  for (let x = OFFICE[0] + 6; x <= OFFICE[0] + 24; x += 8) {
    put(level, 'moderndesk', x, OFFICE[1] + 7, 0);
    put(level, 'retropcdesktop', x, OFFICE[1] + 7, 0);
    put(level, 'officechair', x, OFFICE[1] + 9, 2);
    put(level, 'moderndesk', x, OFFICE[1] + 16, 0);
    put(level, 'desklamp', x, OFFICE[1] + 16, 0);
    put(level, 'officechair', x, OFFICE[1] + 18, 2);
  }
  // Møte- og loungekrok i østre halvdel av kontoret.
  put(level, 'classictable', OFFICE[2] - 11, OFFICE[1] + 11, 0);
  put(level, 'tablelamplit', OFFICE[2] - 11, OFFICE[1] + 11, 0);
  for (const [dx, dz, rot] of [[-2, 0, 1], [2, 0, 3], [0, -2, 0], [0, 2, 2]]) {
    put(level, 'officechair', OFFICE[2] - 11 + dx, OFFICE[1] + 11 + dz, rot);
  }
  put(level, 'sofa', OFFICE[2] - 11, OFFICE[1] + 20, 0);
  put(level, 'tubchair', OFFICE[2] - 6, OFFICE[1] + 20, 3);
  put(level, 'watercooler', OFFICE[0] + 3, OFFICE[1] + 2, 0);
  put(level, 'pottedpalm', OFFICE[2] - 3, OFFICE[1] + 3, 0);
  put(level, 'pottedpalm', OFFICE[0] + 3, OFFICE[3] - 3, 0);
  // Terrassen: kafébord, palmer, benker, søppelkasser og én ensom kontorstol vendt mot byen.
  for (const x of [16, 48, 64]) {
    put(level, 'cafe', x, TERRACE[1] + 3, 0);
    put(level, 'pottedpalm', x + 4, TERRACE[1] + 1, 0);
  }
  put(level, 'gardenbench', 18, TERRACE[3] - 2, 2);
  put(level, 'gardenbench', 50, TERRACE[3] - 2, 2);
  put(level, 'gardenbench', 65, TERRACE[3] - 2, 2);
  put(level, 'officechair', 33, TERRACE[1] + 5, 0); // kontorstolen som ser ut over speilbassenget og byen
  put(level, 'trashcan', TERRACE[2] - 3, TERRACE[1] + 2, 0);
  // Østre heishall.
  put(level, 'elevator', ((EAST[0] + EAST[2]) >> 1) - 2, EAST[1] + 1, 0);
  put(level, 'elevator', ((EAST[0] + EAST[2]) >> 1) + 2, EAST[1] + 1, 0);
  put(level, 'indoorbench', EAST[0] + 3, EAST[3] - 2, 0);
  put(level, 'pottedplant', EAST[2] - 2, EAST[3] - 2, 0);
}

/** 85: retro-kontoret med to-nivås takterrasse og speilbasseng i skumringen. */
export function skywalkLevel(rand, name) {
  const { W, H, FLOOR, LOWER, ROOF, OFFICE, TERRACE, POOL, EAST } = SKYWALK;
  const level = airLevel('office', [W, H], m(ROOF), name);
  level.variant = 'retro';
  room(level, OFFICE, { floor: FLOOR, ceil: ROOF, step: 6, open: 'S' });
  each(level, OFFICE, (x, z, i) => { if (level.lights[i] && x > 30 && z < 24) level.lights[i] = LIGHT.NONE; });
  level.lights[(OFFICE[1] + 12) * W + OFFICE[0] + 22] = LIGHT.FLICKER;
  room(level, EAST, { floor: FLOOR, ceil: ROOF, step: 6 });
  deck(level, TERRACE, FLOOR);
  each(level, TERRACE, (x, z, i) => {
    level.finish[i] = FINISH.TILES;
    if (z >= TERRACE[1] + 6) level.floors[i] = LOWER; // nedre utkikks-promenade (0,2 m trinn)
  });
  // Grunt, stille speilbasseng langs sørkanten av terrassen.
  each(level, POOL, (x, z, i) => {
    level.tiles[i] = TILE.WATER;
    level.floors[i] = LOWER - 3;
    level.ceilings[i] = OPEN;
    level.below[i] = 0;
  });
  opening(level, [EAST[0], TERRACE[1] + 1, EAST[0], TERRACE[1] + 5], FLOOR, ROOF - 6);
  const blocks = [];
  const near = city(blocks);
  furnish(level);
  level.fog = 0.22;
  level.bright = 1.1;
  level.scene = 'city-skywalk';
  level.seamBand = SKYWALK.BAND;
  level.flight = {
    floor: m(FLOOR), roof: m(ROOF), ground: KIT.GROUND,
    halls: [OFFICE, EAST], keep: [TERRACE, ...near], blocks,
  };
  level.spawn = { x: OFFICE[0] + 1.5, z: (SKYWALK.BAND[0] + SKYWALK.BAND[1]) / 2, a: -Math.PI / 2 };
  void rand;
  return level;
}
