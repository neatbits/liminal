// Krittet man har med seg i gåmodus (R, view3d/chalk-marks.js): et merke på veggen man ser på, som Surveyorens merker i brevene –
// et nummer, og en pil langs veggen når man står på skrå mot den (veien man skal, eller kom fra). Her: hvor merket havner. Bare vanlig
// vegg (ikke vinduer eller dører), innenfor rekkevidde, i høyden man ser på (mellom kne og strak arm). Ren logikk.
import { TILE, getTile } from '../core/level.js';
import { floorAt, ceilingAt } from '../core/heights.js';
import { windowInfo } from '../core/windows.js';

export const CHALK = {
  REACH: 1.6, // m: så langt unna veggen kan være (en armlengde og et skritt)
  STEP: 0.03, // m mellom punktene langs blikket
  LOW: 0.35, // m over gulvet: lavest
  HIGH: 2.15, // m over gulvet: høyest (strak arm)
  ARROW: 0.3, // hvor skrått mot veggen man må stå for at merket får en pil (sin av vinkelen langs veggen)
  OUT: 0.004, // m ut fra veggen, så merket ikke flimrer mot den
  MAX: 120, // tavler (veggflater man har tegnet på) i én verden; den eldste forsvinner
  BOARD_H: 2.6, // m: tavlen går fra gulvet og så høyt (eller til taket)
  JUMP: 0.5, // m: lenger enn dette mellom to punkter er et nytt strøk (man så bort, eller gangen flyttet en)
};

/**
 * Tavlen (veggflaten) merket ligger på: én rute bred, fra gulvet i ruten man står i. key: veggruten og normalen. (x0, z0): venstre
 * ende sett mot veggen; (tx, tz): mot høyre langs veggen; y0: gulvet; w × h meter.
 */
export function chalkBoard(level, spot) {
  const [nx, nz] = [spot.nx, spot.nz];
  return boardAt(level, Math.floor(spot.x - nx * 0.5), Math.floor(spot.z - nz * 0.5), nx, nz); // veggruten bak merket
}

/**
 * Tavlen med nøkkelen `key` (fra chalkBoard, lagret i krittsporet, core/chalk-trail.js), eller null når veggen ikke er der lenger
 * (rommet er endret): veggruten må være vegg og ruten foran ikke.
 */
export function boardFromKey(level, key) {
  const [wx, wz, nx, nz] = String(key).split(',').map(Number);
  if (![wx, wz, nx, nz].every(Number.isInteger) || Math.abs(nx) + Math.abs(nz) !== 1) return null;
  if (getTile(level, wx, wz) !== TILE.WALL || getTile(level, wx + nx, wz + nz) === TILE.WALL) return null;
  return boardAt(level, wx, wz, nx, nz);
}

function boardAt(level, wx, wz, nx, nz) {
  const [cx, cz] = [wx + nx, wz + nz]; // ruten foran
  const [tx, tz] = [nz || 0, -nx || 0]; // mot høyre når man ser mot veggen (normalen motsatt av blikket)
  // Flaten: linjen mellom veggruten og ruten foran. Venstre ende: det hjørnet av den som ligger lengst mot −(tx, tz).
  const fx = nx > 0 ? wx + 1 : nx < 0 ? wx : null;
  const fz = nz > 0 ? wz + 1 : nz < 0 ? wz : null;
  const ends = fx !== null ? [[fx, wz], [fx, wz + 1]] : [[wx, fz], [wx + 1, fz]];
  const [x0, z0] = ends.reduce((a, b) => (a[0] * tx + a[1] * tz <= b[0] * tx + b[1] * tz ? a : b));
  const y0 = floorAt(level, cx, cz);
  const h = Math.min(CHALK.BOARD_H, ceilingAt(level, cx, cz) - y0);
  return { key: `${wx},${wz},${nx},${nz}`, x0, z0, tx, tz, nx, nz, y0, w: 1, h };
}

/** Punktet (x, y, z) på tavlen: [u, v] i meter fra venstre ende og fra gulvet. */
export function boardPoint(board, x, y, z) {
  return [(x - board.x0) * board.tx + (z - board.z0) * board.tz, y - board.y0];
}

/**
 * Merket når man står i (x, z) med øynene i høyden eye, ser i retning yaw (som walker.yaw) og pitch: { x, y, z, nx, nz, arrow },
 * der (nx, nz) er veggens normal (ut i rommet) og arrow −1/0/1: pila peker langs (−nz, nx) · arrow, veien man så. Eller null: ingen
 * vegg innen rekkevidde, eller et vindu eller en dør.
 */
export function chalkSpot(level, x, z, eye, yaw, pitch = 0) {
  const [fx, fz] = [-Math.sin(yaw), -Math.cos(yaw)];
  const flat = Math.cos(pitch);
  let [cx, cz] = [Math.floor(x), Math.floor(z)];
  if (getTile(level, cx, cz) === TILE.WALL) return null;
  for (let d = CHALK.STEP; d <= CHALK.REACH; d += CHALK.STEP) {
    const [px, pz] = [x + fx * d * flat, z + fz * d * flat];
    const [nx, nz] = [Math.floor(px), Math.floor(pz)];
    if (nx === cx && nz === cz) continue;
    if (getTile(level, nx, nz) !== TILE.WALL) { [cx, cz] = [nx, nz]; continue; }
    if (windowInfo(level, nx, nz)) return null;
    // Flaten man treffer: grensen mellom ruten man står i (cx, cz) og veggruten. Hjørner (diagonalt) teller ikke.
    const [dx, dz] = [nx - cx, nz - cz];
    if (dx && dz) return null;
    const plane = dx ? (dx > 0 ? nx : cx) : (dz > 0 ? nz : cz);
    const t = dx ? (plane - x) / (fx * flat) : (plane - z) / (fz * flat);
    if (!(t > 0) || t > CHALK.REACH) return null;
    const floor = floorAt(level, cx, cz);
    const top = Math.min(floor + CHALK.HIGH, ceilingAt(level, cx, cz) - 0.15);
    const y = Math.min(top, Math.max(floor + CHALK.LOW, eye + Math.tan(pitch) * t));
    const [wx, wz] = [-dx || 0, -dz || 0]; // normalen, ut i rommet (aldri −0)
    const along = fx * -wz + fz * wx; // langs veggen (høyre sett mot den)
    const arrow = Math.abs(along) >= CHALK.ARROW ? Math.sign(along) || 0 : 0;
    return { x: x + fx * flat * t + wx * CHALK.OUT, y, z: z + fz * flat * t + wz * CHALK.OUT, nx: wx, nz: wz, arrow };
  }
  return null;
}
