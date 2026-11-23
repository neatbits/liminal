// Bokgangen (et sjeldent nivå, gen/rare-levels.js; temaet `bookstacks` i core/themes-rare-more.js): en smal gang mellom bokhyller
// som går 14 m opp i disen, med én rekke lysrør midt i taket, mellom to små bokhaller. Hyllene er veggen (textures/library.js
// bookWall). Gangen er lik hele veien, så den uendelige gangen (world/anomalies.js) flytter en tilbake noen ganger (`endless`) før
// man når hallen i den andre enden; der ligger en åpen bok på gulvet (nivåets ting i Noclip, nivå 50). Ren logikk.
import { createLevel, TILE, LIGHT } from '../core/level.js';
import { DOOR } from '../core/doors.js';
import { yawFromDir } from '../core/spawn.js';
import { objectFits } from '../core/objects.js';
import { fillRect } from './util.js';
import { exitCandidate } from './exits.js';

export const STACKS_THEME = 'bookstacks';
export const STACKS = {
  LOBBY: 6, // ruter lange haller i hver ende
  AISLE: [5, 7], // radene gangen går i (3 brede); hallene er 1–11
  H: 13,
  LAMP: 3, // ruter mellom lysrørene i gangen: går opp i flyttingen (48 m, temaets loopRepeats)
  LENGTH: 102, // gangen: litt over 2 · 48 m, som glassbroen (world/anomalies.js trenger det på hver side av midten)
  LAPS: [2, 3], // runder før gangen slipper
};

/** Gangen: hall, gang og hall langs x, startpunktet i den første hallen. margin: ruter i hver ende til gangene i Noclip. */
export function stacksLevel(rand, name, { margin = 0 } = {}) {
  const { H, AISLE, LAMP, LENGTH } = STACKS;
  const lobby = Math.max(STACKS.LOBBY, margin + 4);
  const w = 1 + lobby + LENGTH + lobby + 1;
  const level = createLevel({ theme: STACKS_THEME, w, h: H, name });
  level.endless = STACKS.LAPS;
  const [x0, x1] = [1 + lobby, w - 2 - lobby]; // gangen
  fillRect(level, 1, 1, lobby, H - 2, TILE.FLOOR);
  fillRect(level, x1 + 1, 1, w - 2, H - 2, TILE.FLOOR);
  fillRect(level, x0, AISLE[0], x1, AISLE[1], TILE.FLOOR);
  const mid = (AISLE[0] + AISLE[1]) / 2;
  // Lysrørene: midt i gangen hver LAMP. rute (gangen gjentar seg), og noen i hver hall.
  for (let x = x0 + 1; x <= x1; x += LAMP) level.lights[mid * w + x] = LIGHT.ON;
  for (const x of [3, lobby - 1, x1 + 3, w - lobby]) for (const z of [3, H - 4]) level.lights[z * w + x] = LIGHT.ON;
  // Den åpne boka: på gulvet i hallen i den andre enden, rett der gangen slutter, litt skjev (gateSpot: tingen i Noclip).
  const book = { id: 'openbook', x: x1 + 2, z: mid, rot: rand() < 0.5 ? 1 : 3, off: [0.1, 0.18], gateSpot: true };
  if (objectFits({ ...level, objects: [book] }, book, [book])) level.objects = [book];
  level.spawn = { x: 2.5, z: H / 2, a: yawFromDir(1, 0) };
  // Utgangen er bakerst i hallen i den andre enden; en til i siden der (bare utenfor Noclip, der gangene står i kantene).
  if (!margin) {
    for (const [x, z] of [[w - 1, Math.floor(H / 2)], [w - 1, 3]]) {
      if (!exitCandidate(level, x, z)) continue;
      const i = z * w + x;
      level.tiles[i] = TILE.DOOR;
      level.lights[i] = LIGHT.NONE;
      level.meta[i] = DOOR.CLOSED;
    }
  }
  return level;
}
