// «Ellis var her»-spor i Noclip: på tolv faste nivåer langs reisen står et lite hvilehjørne (klappstol, krus, perm eller vekkerklokke)
// inntil en vegg der Ellis har skrevet en kort krittbeskjed (pil mot utgangen, strektelling av dager eller en advarsel).
// Ren logikk — selve krittet tegnes på veggen av view3d/chalk-marks.js (drawMark) via view3d/noclip-chalk.js.
import { TILE, getTile } from '../core/level.js';
import { ceilingAt } from '../core/heights.js';
import { windowInfo } from '../core/windows.js';
import { objectFits } from '../core/objects.js';
import { footprintCells } from '../core/object-pose.js';
import { getTheme } from '../core/themes.js';
import { reachableCells } from './tapes.js';
import { SEAM } from './zone-corridor.js';

/** Tolv faste hvilehjørner + krittmerker langs Noclip-reisen. */
export const ELLIS_TRACES = Object.freeze({
  6: { text: 'KEEP EAST', arrow: true, props: ['foldingchair', 'mug'] },
  14: { text: 'DAY 4', tally: 4, props: ['foldingchair', 'binder'] },
  21: { text: 'LIGHTS FAIL HERE', arrow: true, props: ['stool', 'mug'] },
  31: { text: 'KEEP MOVING', arrow: true, props: ['foldingchair', 'alarmclock'] },
  39: { text: 'DAY 9', tally: 5, props: ['foldingchair', 'kettle'] },
  48: { text: 'IT LISTENS', props: ['stool', 'binder'] },
  57: { text: 'STILL GOING', arrow: true, props: ['foldingchair', 'mug'] },
  66: { text: 'DON’T LOOK BACK', props: ['foldingchair', 'alarmclock'] },
  74: { text: 'CHECK THE WALLS', arrow: true, props: ['stool', 'binder'] },
  79: { text: 'DAY 19', tally: 5, props: ['foldingchair', 'mug'] }, // ikke 82: engen er utendørs, og der står ingen spor (placeEllisTrace)
  89: { text: 'ALMOST THERE', arrow: true, props: ['foldingchair', 'kettle'] },
  95: { text: 'DOOR AT 100', arrow: true, props: ['foldingchair', 'binder'] },
});

// Veggretning (dx, dz) fra gulvruten → normalen (nx, nz) ut i rommet og gjenstandens rot (0=S, 1=W, 2=N, 3=E).
const WALL_SIDES = [
  [0, -1, 0, 1, 0],
  [0, 1, 0, -1, 2],
  [-1, 0, 1, 0, 3],
  [1, 0, -1, 0, 1],
];

/**
 * Plasserer Ellis’ hvilehjørne og krittmerke (level.ellisMark) inntil en nåbar vegg omtrent midt på ruten.
 * Returnerer { mark, placed } eller null om nivået ikke har spor eller ikke har ledig vegg.
 */
export function placeEllisTrace(level, depth, startCell, exitRow) {
  const spec = ELLIS_TRACES[depth];
  if (!spec || getTheme(level.theme)?.outdoor) return null;
  const reach = reachableCells(level, startCell[0] + 0.5, startCell[1] + 0.5);
  const taken = footprintCells(level);
  const lo = SEAM.S + 2;
  const hi = level.w - SEAM.S - 3;
  if (hi <= lo) return null;
  const targetX = lo + (hi - lo) * 0.45;
  const targetZ = (startCell[1] + (exitRow ?? level.h / 2)) / 2;

  const spots = [];
  for (let z = 1; z < level.h - 1; z++) {
    for (let x = lo; x <= hi; x++) {
      const idx = z * level.w + x;
      if (!reach[idx] || getTile(level, x, z) !== TILE.FLOOR) continue;
      if (ceilingAt(level, x, z) < 2.2 || taken.has(idx)) continue;
      for (const [dx, dz, nx, nz, rot] of WALL_SIDES) {
        const [wx, wz] = [x + dx, z + dz];
        if (getTile(level, wx, wz) !== TILE.WALL || windowInfo(level, wx, wz)) continue;
        // Foretrekk nord- eller sørvegg når pilen skal peke østover mot utgangen.
        const prefer = spec.arrow && dz !== 0 ? -3 : 0;
        const score = Math.hypot(x - targetX, z - targetZ) + prefer;
        spots.push({ x, z, wx, wz, nx, nz, rot, score });
      }
    }
  }
  spots.sort((a, b) => a.score - b.score);

  for (const s of spots) {
    const [chairId, extraId] = spec.props;
    const chair = { id: chairId, x: s.x, z: s.z, rot: s.rot, ellisCamp: true };
    if (!objectFits(level, chair, [...level.objects, chair])) continue;
    const placed = [chair];
    // Prøv å sette kruset / permen / vekkerklokken på en fri naborute langs samme vegg.
    const [tx, tz] = [s.nz || 0, -s.nx || 0];
    if (extraId) {
      for (const dir of [1, -1]) {
        const [ex, ez] = [s.x + tx * dir, s.z + tz * dir];
        const eidx = ez * level.w + ex;
        if (!reach[eidx] || getTile(level, ex, ez) !== TILE.FLOOR || taken.has(eidx)) continue;
        const extra = { id: extraId, x: ex, z: ez, rot: s.rot, ellisCamp: true };
        if (objectFits(level, extra, [...level.objects, chair, extra])) {
          placed.push(extra);
          break;
        }
      }
    }
    level.objects = [...level.objects, ...placed];
    // Retningen på pilen langs tavlen (+1 = mot øst sett mot veggen, −1 = motsatt, 0 = ingen pil).
    const arrowDir = spec.arrow ? (s.nz === 1 ? 1 : s.nz === -1 ? -1 : 1) : 0;
    level.ellisMark = {
      key: `${s.wx},${s.wz},${s.nx},${s.nz}`,
      text: spec.text,
      arrow: arrowDir,
      tally: spec.tally ?? 0,
    };
    return { mark: level.ellisMark, placed };
  }
  return null;
}
