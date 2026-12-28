// Tekstene appen viser om rommet: statuslinjen for verktøy, rommerket og rutens info.
import { TILE, inBounds } from '../core/level.js';
import { ceilingAt, depthAt, floorAt, stairSpan, deckAt } from '../core/heights.js';
import { DOOR, doorInfo } from '../core/doors.js';
import { slidesAt, slidePath } from '../core/slides.js';
import { bridgesAt } from '../core/curved-bridge-edit.js';
import { OBJECTS, objectsAt } from '../core/objects.js';
import { windowInfo } from '../core/windows.js';
import { SHAPES } from '../editor/tools.js';
import { isEscalator, ESCALATOR_DOWN } from '../core/escalators.js';
import { isRamp } from '../core/ramps.js';
import { $ } from '../ui/dom.js';
import { FINISH, FINISHES } from '../core/finishes.js';

const NAMES = {
  [TILE.WALL]: 'Wall',
  [TILE.FLOOR]: 'Floor',
  [TILE.WATER]: 'Water',
  [TILE.PILLAR]: 'Pillar',
  [TILE.DOOR]: 'Doorway',
  [TILE.STAIRS]: 'Stairs',
  [TILE.CRAWL]: 'Crawlway',
};
const DOOR_NAMES = { [DOOR.CLOSED]: 'Closed', [DOOR.AJAR]: 'Ajar', [DOOR.OPEN]: 'Open' };
const m = (v) => `${+v.toFixed(1)} m`;

/** «x 3 m · y 4 m · Water · 1.5 m deep · ceiling 2.7 m» for ruten under pekeren. */
export function hoverText(level, cell) {
  if (!cell || !level || !inBounds(level, cell[0], cell[1])) return '';
  const [x, z] = cell;
  const tile = level.tiles[z * level.w + x];
  const name = isEscalator(level, x, z) ? `Escalator (${level.meta[z * level.w + x] & ESCALATOR_DOWN ? 'down' : 'up'})` : isRamp(level, x, z) ? 'Ramp' : NAMES[tile];
  const parts = [`x ${x} m`, `y ${z} m`, windowInfo(level, x, z) ? 'Window' : name];
  const door = doorInfo(level, x, z);
  if (door?.state) parts.push(door.oneSided ? `${DOOR_NAMES[door.state]} door to nowhere` : `${DOOR_NAMES[door.state]} door`);
  if (tile === TILE.WATER) parts.push(`${m(depthAt(level, x, z))} deep`);
  if (tile === TILE.STAIRS) {
    const { bottom, top } = stairSpan(level, x, z);
    parts.push(`${+bottom.toFixed(1)}–${m(top)}`);
  } else if (tile !== TILE.WALL && tile !== TILE.WATER && floorAt(level, x, z) > 0) {
    parts.push(`floor ${m(floorAt(level, x, z))}`);
  }
  if (deckAt(level, x, z)) parts.push(`deck ${m(deckAt(level, x, z))}`);
  const finish = level.finish[z * level.w + x];
  if (tile !== TILE.WALL && tile !== TILE.WATER && finish) parts.push(finish === FINISH.TILES ? 'tiled' : FINISHES[finish]?.label ?? 'finish');
  for (const i of slidesAt(level, x, z)) {
    const path = slidePath(level, level.slides[i]);
    parts.push(path.problem ? `slide: ${path.problem}` : `${path.color} ${path.wave ? 'wave slide' : path.tube ? 'tube slide' : 'slide'} from ${m(path.h0)}`);
  }
  for (const i of bridgesAt(level, x + 0.5, z + 0.5)) parts.push(`bridge ${m(level.bridges[i].y)}`);
  for (const i of objectsAt(level, x, z)) parts.push(OBJECTS[level.objects[i].id]?.label ?? 'object');
  if (tile !== TILE.WALL) parts.push(`ceiling ${m(ceilingAt(level, x, z))}`);
  return parts.join(' · ');
}

export function toolText({ tool, shape, brush, zone, doorState, slideShape, slideColor, bridgeHeight, bridgeWidth, objectId, escalatorDown, mirrorX, mirrorZ, pasting, clipboard }) {
  const sym = [mirrorX && 'Mirror X', mirrorZ && 'Mirror Z'].filter(Boolean).join(' + ');
  const tag = (text) => (sym && !['select', 'eyedropper', 'spawn', 'stairs', 'slide', 'bridge', 'ladder', 'elevator'].includes(tool.kind) ? `${text} · ${sym}` : text);
  if (tool.kind === 'select') {
    if (pasting && clipboard) return `Paste ${clipboard.w} × ${clipboard.h} m · click to stamp · R rotate · H/V flip · Esc cancel`;
    return 'Select · drag a region (Ctrl+C/V) or click an object to inspect';
  }
  if (tool.kind === 'eyedropper') return 'Pick · click any cell or object to sample its tool';
  if (tool.kind === 'spawn') return `${tool.label} · click and drag to aim`;
  if (tool.kind === 'door') return tag(`${tool.label} (${DOOR_NAMES[doorState].toLowerCase()}) · click a wall or doorway`);
  if (tool.kind === 'object') return tag(`${tool.label} (${OBJECTS[objectId]?.label}) · click a floor cell, click again to turn`);
  if (tool.escalator) return `${tool.label} (${escalatorDown ? 'down' : 'up'}) · drag from lower to upper landing, ${brush} m wide`;
  if (tool.kind === 'ladder') return `${tool.label} · click a floor cell under the floor above, click again to turn it`;
  if (tool.kind === 'elevator') return `${tool.label} · click to place a 4 × 4 m shaft through the building, click again to turn it`;
  if (tool.kind === 'stairs') return `${tool.label} · drag from bottom to top, ${brush} m wide`;
  if (tool.kind === 'slide') return `${tool.label} (${slideColor} ${slideShape ?? 'open'}) · drag from a raised floor to the water`;
  if (tool.kind === 'bridge') return `${tool.label} (${bridgeWidth ?? 3} m, ${m(bridgeHeight ?? 4)}) · drag a curved path`;
  const shapeLabel = SHAPES.find((s) => s.id === shape)?.label;
  const label = tool.layer === 'finish' ? `${tool.label} (${FINISHES[zone.finish]?.label})` : tool.kind === 'zone' ? `${tool.label} ${m(zone[tool.layer])}` : tool.label;
  return tag(`${label} · ${shapeLabel}, ${brush} m`);
}

export function renderBadge(level, dirty) {
  const badge = $('#room-badge');
  badge.replaceChildren();
  const b = document.createElement('b');
  b.textContent = level.name;
  badge.append(b, ` · ${level.w} × ${level.h} m · ceiling ${level.height} m${dirty ? ' · unsaved' : ''}`);
}
