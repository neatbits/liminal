// Flere håndbygde brev-scener i Noclip (gen/noclip-scenes.js):
// – nivå 62, Gate 0 (brev 62: «BOARDING – gate 0, no destination. Nobody at the desk. A queue of empty barriers.»)
// – nivå 72, barnetegningen (brev 72: «a yellow box with a stick figure inside, and a door drawn on the outside»)
// – nivå 81, de hundre brevene (brev 81: «A room with a hundred letters on the floor, all folded, all white, in rows.»)
// Hver scene setter sin egen sperreting (gateSpot: gen/gate-items.js). Ren logikk.
import { TILE, LIGHT } from '../core/level.js';
import { DOOR, setDoor } from '../core/doors.js';
import { hall, lightGrid, windowRow, put, fit } from './scene-kit.js';
import { trimHall } from './hall-trim.js';

/** 62: høy avgangshall ved Gate 0 – én tom skranke, tomme køsperrer, avgangstavlen (story-more.js gjør den til fidsgate0) og bagasjen i køen. */
export function gateZeroLevel(rand, name, { margin = 8 } = {}) {
  const { level, x0, x1, z0, z1 } = hall('airport', [62, 34], 5.4, name, margin);
  windowRow(level, 0, x0, x1, 4); // glassveggen mot rullebanen i nord
  const cx = Math.floor((x0 + x1) / 2);
  // Tom gaten-skranke langs sørveggen, med avgangstavle rett foran (story-more.js gateZero bytter den nærmeste fids til fidsgate0).
  put(level, 'checkin', cx, z1 - 2, 2);
  put(level, 'fids', cx - 5, z1 - 4, 2);
  put(level, 'speaker', cx - 2, z1 - 4, 2, { speak: 'pa_gate0' }); // flyplass-PA over Gate 0
  put(level, 'walldoor', cx + 4, z1, 2); // lukket ombordstigningsdør bak gaten
  // Tom kø i sikksakk foran gaten (åpen passasje rundt begge ender).
  for (let x = cx - 9; x <= cx + 9; x++) {
    if (Math.abs(x - cx) !== 5) put(level, 'stanchion', x, z1 - 6, 0);
    if (Math.abs(x - cx) !== 2 && Math.abs(x - cx) < 8) put(level, 'stanchion', x, z1 - 9, 0);
  }
  // Bagasjen som står igjen midt i køen: nivåets sperreting (gate-items.js: GATE 0. Boarding: now.).
  put(level, 'luggage', cx + 2, z1 - 7, 1, { gateSpot: true });
  level.lights[(z1 - 7) * level.w + (cx + 2)] = LIGHT.ON;
  // Seterader mot rullebanen i nord, delt av midtgangen.
  for (const dz of [4, 8]) {
    for (let x = x0 + 5; x <= x1 - 6; x += 4) {
      if (Math.abs(x - cx) <= 4) continue;
      put(level, 'airportseats', x, z0 + dz, 2);
    }
  }
  put(level, 'luggagecart', x0 + 3, z1 - 3, 3);
  for (const [x, v] of [[x0 + 6, 0], [x1 - 6, 5]]) fit(level, 'airsign', x, z0 + 14, 1, { v });
  trimHall(level, [x0, z0, x1, z1], { from: 5, step: 10, pilasters: false });
  level.bright = 1.18;
  level.fog = 0.72;
  lightGrid(level, [x0, z0, x1, z1], [5, 5], [2, 2]);
  return level;
}

/** 72: det stille barnerommet med en enslig lukket boks midt i salen – dør på utsiden og pappesken med fargestiftene inni. */
export function nurseryLevel(rand, name, { margin = 8 } = {}) {
  const { level, x0, x1, z0, z1 } = hall('playroom', [56, 30], 2.7, name, margin);
  level.look = 1; // Pastel (The Quiet Nursery)
  const [cx, cz] = [Math.floor((x0 + x1) / 2), Math.floor((z0 + z1) / 2)];
  const [bx0, bx1, bz0, bz1] = [cx - 4, cx + 4, cz - 4, cz + 4];
  // Boksen midt i rommet: fire vegger, to dører (vest og øst) og én falsk dør på utsiden av nordveggen.
  for (let x = bx0; x <= bx1; x++) {
    level.tiles[bz0 * level.w + x] = TILE.WALL;
    level.tiles[bz1 * level.w + x] = TILE.WALL;
  }
  for (let z = bz0; z <= bz1; z++) {
    level.tiles[z * level.w + bx0] = TILE.WALL;
    level.tiles[z * level.w + bx1] = TILE.WALL;
  }
  for (const dx of [bx0, bx1]) {
    level.tiles[cz * level.w + dx] = TILE.DOOR;
    setDoor(level, dx, cz, DOOR.OPEN);
  }
  put(level, 'walldoor', cx, bz0 - 1, 2); // døren utenpå boksen (som i barnetegningen)
  // Pappesken med fargestiftene (gate-items.js) midt inne i boksen under ett enslig lys.
  put(level, 'cardbox', cx, cz, 0, { gateSpot: true });
  level.lights[cz * level.w + cx] = LIGHT.ON;
  // Noen få myke klosser og stoler spredt i det stille rommet rundt boksen.
  for (const [x, z, rot] of [[x0 + 5, z0 + 3, 0], [x1 - 5, z0 + 4, 1], [x0 + 6, z1 - 4, 2], [x1 - 6, z1 - 3, 3]]) {
    put(level, 'foldingchair', x, z, rot);
  }
  lightGrid(level, [x0, z0, x1, z1], [7, 6], [2, 2]);
  // Bare midtlyset inne i boksen.
  for (let z = bz0 + 1; z < bz1; z++) for (let x = bx0 + 1; x < bx1; x++) {
    if (x !== cx || z !== cz) level.lights[z * level.w + x] = LIGHT.NONE;
  }
  return level;
}

/** 81: en stille, høy hotellsal med søylerekker og lukkede dører langs veggene – stor åpen flate i midten til de hundre brevene (letterrows). */
export function hundredLettersLevel(rand, name, { margin = 8 } = {}) {
  const { level, x0, x1, z0, z1 } = hall('hotel', [60, 32], 4.2, name, margin);
  const [cx, cz] = [Math.floor((x0 + x1) / 2), Math.floor((z0 + z1) / 2)];
  // Søylerader langs begge langsidene, med en bred, helt åpen midtsal (plass til letterrows fra gen/story.js).
  for (let x = x0 + 5; x <= x1 - 5; x += 5) {
    level.tiles[(z0 + 4) * level.w + x] = TILE.PILLAR;
    level.tiles[(z1 - 4) * level.w + x] = TILE.PILLAR;
  }
  // Lukkede hotelldører langs nord- og sørveggen.
  for (let x = x0 + 4; x <= x1 - 4; x += 4) {
    put(level, 'walldoor', x, z0, 0);
    put(level, 'walldoor', x, z1, 2);
  }
  // Et lite sidebord i østre halvdel av midtsalen med bunken av brev (gateSpot: «It is one of the hundred.»).
  const gx = cx + 6;
  put(level, 'sidetable', gx, cz, 1);
  put(level, 'papers', gx, cz, 1, { gateSpot: true });
  level.lights[cz * level.w + gx] = LIGHT.ON;
  // Myk, jevn belysning langs søyleradene og over midtsalen, med klar nok luft til å se søylene og de hundre brevene.
  level.bright = 1.28;
  level.fog = 0.42;
  lightGrid(level, [x0, z0, x1, z1], [4, 4], [2, 2]);
  return level;
}
