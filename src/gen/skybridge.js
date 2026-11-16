// Glassbroen (et sjeldent nivå, gen/rare-levels.js; temaet `skybridge` i core/themes-rare.js): en lang gang av glass høyt
// over en tom by i skumringen (byen fra betongsalene, core/window-views.js), mellom to små lobbyer. Gangen er helt lik hele
// veien (glass, lys hver 4. meter), så den uendelige gangen (world/anomalies.js) flytter en tilbake noen ganger (`endless`)
// før man når lobbyen i den andre enden. Utsikten gjentar seg like langt (period), så ingenting hopper. Ren logikk.
import { createLevel, TILE, LIGHT } from '../core/level.js';
import { paintWindows } from '../core/windows.js';
import { DOOR } from '../core/doors.js';
import { yawFromDir } from '../core/spawn.js';
import { fillRect } from './util.js';
import { exitCandidate } from './exits.js';

export const SKYBRIDGE_THEME = 'skybridge';
const LOBBY = 6; // ruter lange lobbyer i hver ende
const BRIDGE = [5, 7]; // radene gangen går i (3 brede); lobbyene er 1–11, så gangen ikke regnes som en del av dem
const H = 13;
const LAMP = 4; // ruter mellom lysene i gangen: perioden
export const SKYBRIDGE_LAPS = [2, 3]; // runder før gangen slipper (world/anomalies.js Loops)

/**
 * Broen: lobby, gang og lobby langs x, med startpunktet i den første lobbyen. margin: ruter i hver ende til gangene i Noclip
 * (lobbyene blir lengre, så gangen inn ender i lobbyen og ikke på broen).
 */
export function skybridgeLevel(rand, name, { margin = 0 } = {}) {
  const lobby = Math.max(LOBBY, margin + 4);
  // Gangen: flyttingen er 48 m (core/themes-rare.js), og den uendelige gangen (world/anomalies.js) trenger så mye på hver side av
  // midten – litt over 2 · 48, for leddene mot lobbyene regnes ikke med.
  const length = margin ? 100 : 100 + Math.floor(rand() * 2) * 4;
  const w = 1 + lobby + length + lobby + 1;
  const level = createLevel({ theme: SKYBRIDGE_THEME, w, h: H, name });
  level.sky = 'dusk';
  level.endless = SKYBRIDGE_LAPS;
  const [x0, x1] = [1 + lobby, w - 2 - lobby]; // gangen
  fillRect(level, 1, 1, lobby, H - 2, TILE.FLOOR);
  fillRect(level, x1 + 1, 1, w - 2, H - 2, TILE.FLOOR);
  fillRect(level, x0, BRIDGE[0], x1, BRIDGE[1], TILE.FLOOR);
  // Glass langs hele gangen, og i lobbyenes langvegger.
  const glass = [];
  for (let x = x0; x <= x1; x++) glass.push([x, BRIDGE[0] - 1], [x, BRIDGE[1] + 1]);
  for (const [a, b] of [[1, lobby], [x1 + 1, w - 2]]) for (let x = a; x <= b; x++) glass.push([x, 0], [x, H - 1]);
  paintWindows(level, glass, true);
  // Lysene: midt i gangen hver LAMP. rute (gangen gjentar seg), og et par i hver lobby.
  for (let x = x0 + 1; x <= x1; x += LAMP) level.lights[(BRIDGE[0] + 1) * w + x] = LIGHT.ON;
  for (const x of [3, lobby - 1, x1 + 3, w - lobby]) for (const z of [3, H - 4]) level.lights[z * w + x] = LIGHT.ON;
  level.spawn = { x: 2.5, z: H / 2, a: yawFromDir(1, 0) };
  // Utgangen er bakerst i lobbyen i den andre enden; en til i siden der.
  for (const [x, z] of [[w - 1, Math.floor(H / 2)], [w - 1, 3]]) {
    if (!exitCandidate(level, x, z)) continue;
    const i = z * w + x;
    level.tiles[i] = TILE.DOOR;
    level.lights[i] = LIGHT.NONE;
    level.meta[i] = DOOR.CLOSED;
  }
  return level;
}
