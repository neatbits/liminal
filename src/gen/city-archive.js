// Historien om den mystiske betongbyen («Meridian Prototype IV · Sector 0»): 12 sammenhengende dokumenter
// spredt over by-nivåene i Noclip — fordelt på 4 messingplaketter, 4 sammenrullede blåkopier og 4 CRT-terminaler.
// Samler man alle 12, låses UV-filteret (U på lommelykten) opp og avslører skjulte arkitektmerker på veggene. Ren logikk.
import { TILE, getTile } from '../core/level.js';
import { floorAt } from '../core/heights.js';
import { OBJECTS, objectFits, objectsAt } from '../core/objects.js';
import { reachableCells } from './tapes.js';
import { SEAM } from './zone-corridor.js';

export const CITY_ARCHIVE = Object.freeze([
  {
    id: 1, depth: 3, code: 'M-01', kind: 'plaque', sector: 'Transit Ring · Line 0', date: '1984-04-12',
    title: 'Inauguration of Prototype IV',
    body: 'MERIDIAN PROTOTYPE IV — MUNICIPAL TRANSIT TRIAL. Line 0 opens today for automated rolling-stock calibration. Zero residential permits have been issued for Sector 0. All station clocks are synchronized to Civic Hall.',
    note: 'Bolted to the tiled concourse wall. The brass screws are spotless, as if the trains only stopped yesterday.',
  },
  {
    id: 2, depth: 22, code: 'M-02', kind: 'plaque', sector: 'North Roofdeck · Survey Point A', date: '1985-09-03',
    title: 'Aerial Survey 04',
    body: 'SURVEY PLAQUE A-04: Photogrammetry pass confirms 118 poured-concrete blocks standing on grid. Anomaly noted along East Viaduct — two residential towers appear on film that are absent from the approved county tender.',
    note: 'Mounted on the concrete stairwell wall overlooking the upper parking deck.',
  },
  {
    id: 3, depth: 33, code: 'M-03', kind: 'blueprint', sector: 'Housing Block 14', date: '1986-02-19',
    title: 'Block 14 Occupancy Simulation',
    body: 'SHEET 14-B (REVISED): Corridor acoustics and hallway illumination meet municipal target. Automated timers cycle apartment curtains at 07:00 and 21:30 to test street-level luminance. Do not enter Unit 408 during lamp calibration.',
    note: 'A Prussian-blue architectural roll weighted down at the corners. Someone circled the stairwell twice in red pencil.',
  },
  {
    id: 4, depth: 38, code: 'M-04', kind: 'plaque', sector: 'Planning Room · Scale 1:200', date: '1986-11-28',
    title: 'The 1:200 Table Model',
    body: 'SCALE MODEL — SECTOR 0 MASTER PLAN. Whenever a new block is approved, the plaster miniature is glued here first. Note from junior draftsman: "Three blocks appeared on the table Tuesday morning. Nobody signed out the plaster."',
    note: 'Pinned beside the miniature concrete towers. The miniature has more buildings than the map on the wall.',
  },
  {
    id: 5, depth: 40, code: 'M-05', kind: 'terminal', sector: 'Observation Tower · Terminal #01', date: '1987-06-14',
    title: 'North Sector Signal',
    body: 'OBSERVATION LOG B-11: Streetlights in Districts 6 through 9 switched on at dusk despite the main substation being locked out since March. Night watch reports footsteps on the pedestrian skywalks; thermal cameras record empty concrete.',
    note: 'Saved on an active observation terminal high above the concrete grid.',
  },
  {
    id: 6, depth: 43, code: 'M-06', kind: 'terminal', sector: 'Civic Gallery · Terminal #02', date: '1988-01-09',
    title: 'Municipal Terminal #02',
    body: 'CLERK LOG // MERIDIAN OS v2.4: We halted concrete deliveries in October, yet the eastern horizon gained four avenues over winter. The rooms inside the blocks are furnished with catalog stock — identical sofas, identical lamps, no price tags.',
    note: 'Retrieved from a warm phosphor CRT still humming on a gallery desk.',
  },
  {
    id: 7, depth: 56, code: 'M-07', kind: 'plaque', sector: 'School Rooftop Court', date: '1988-08-22',
    title: 'Civic Lighting Schedule Revision',
    body: 'NOTICE TO MAINTENANCE STAFF: Rooftop floodlights and schoolyard bells remain on automatic Saturday schedule. Please disregard any chimes heard from lower courtyards; no classes have ever been assigned to Sector 0.',
    note: 'Enamel notice screwed to the concrete parapet overlooking the silent towers.',
  },
  {
    id: 8, depth: 75, code: 'M-08', kind: 'blueprint', sector: 'Cooling Tower · Sub-Grid', date: '1989-03-17',
    title: 'Sub-Grid Thermal Log',
    body: 'COOLING SECTION 07: Condenser loops draw 14 MW continuously with no industrial load on file. Heat signature traces downward beneath the viaduct into tiled cisterns and yellow service halls not shown on municipal deeds.',
    note: 'Damp blueprint spread over a steel grate. The margin reads: "It is keeping the rooms warm for someone."',
  },
  {
    id: 9, depth: 79, code: 'M-09', kind: 'terminal', sector: 'Avenue Dispatch · Terminal #05', date: '1989-10-30',
    title: 'Night Watch Dispatch',
    body: 'DISPATCH ARCHIVE 79: All six perimeter gates were welded shut at 18:00. At 23:40 a guard reported a single sedan parked outside a storefront on the north edge of the city. By morning the road ran straight into a stairwell.',
    note: 'Saved in the local terminal spool before the printer ran out of tractor-feed paper.',
  },
  {
    id: 10, depth: 88, code: 'M-10', kind: 'blueprint', sector: 'East Bridge · Span Sheet C', date: '1990-05-05',
    title: 'The Unmapped Viaduct',
    body: 'SPAN SHEET C-00: Survey triangulation failed. The bridge spans 4.2 km across a basin that measures 1.8 km from the ground. Whoever walks far enough east leaves Meridian’s grid and enters its memory of rooms.',
    note: 'Weighed down against the wind on the bridge walkway. The east end of the drawing trails off into blank paper.',
  },
  {
    id: 11, depth: 95, code: 'M-11', kind: 'blueprint', sector: 'Unfinished Block · Site 95', date: '1991-01-14',
    title: 'Stop-Work Order (Unsigned)',
    body: 'FINAL ARCHITECTURAL MEMO: Do not demolish Prototype IV. Every wall we take down reappears two corridors deeper with older carpet and quieter light. Leave the cranes where they stand. Leave one door unlocked at the end.',
    note: 'Rolled inside a concrete column alcove. The signature line is blank.',
  },
  {
    id: 12, depth: 98, code: 'M-12', kind: 'terminal', sector: 'Penthouse · Terminal #00', date: '1991-09-01',
    title: 'Appendix H: The Showroom',
    body: 'APPENDIX H — ORIGIN ANCHOR: Prototype IV required one ordinary building outside the grid to copy its furniture, tiles, and fluorescent ballasts from. Lease signed for a small suburban store: HOME & HOME. Keep the storeroom wall painted matte black.',
    note: 'Final file on the penthouse terminal. Collecting all 12 records unlocks the UV Architect Filter (press U with flashlight).',
  },
]);

export const ARCHIVE_BY_DEPTH = new Map(CITY_ARCHIVE.map((r) => [r.depth, r]));
export const ARCHIVE_BY_ID = new Map(CITY_ARCHIVE.map((r) => [r.id, r]));

/** Skjulte UV-reaktive arkitektmerker som bare lyser opp i UV-lommelykten (U) etter at hele arkivet er funnet. */
export const UV_MARKS = Object.freeze({
  0:  'ANCHOR 00 · HOME & HOME\nDO NOT PAINT OVER STOREROOM WALL',
  1:  'MERIDIAN SUB-LEVEL 01\nBALLAST COPY OK · FOLLOW EAST →',
  3:  'LINE 0 → SECTOR 0\nZERO PASSENGERS SCHEDULED',
  16: 'PARLOR NODE 16\nDO NOT PLAY THE EMPTY CHAIR',
  22: 'SURVEY POINT A-04 · ROOFDECK\nTWO UNAPPROVED TOWERS TO THE EAST',
  38: 'SCALE 1:200 · CHECK THE TABLE\nEXTRA BLOCKS APPEAR OVERNIGHT',
  40: 'TOWER TERMINAL B-11 · ACTIVE\nLIGHTS ON WITHOUT GRID POWER',
  56: 'SECTOR 0 · SATURDAY LOOP\nBELLS RING AT 09:00 / 15:00',
  75: 'THERMAL RETURN → 14 MW\nKEEPING THE ROOMS WARM',
  88: 'RELAY C-00 · SPAN 4.2 KM\nGRID ENDS PAST THE BRIDGE',
  95: 'STOP-WORK ORDER UNSIGNED\nIT BUILDS FASTER THAN WE DRAW',
  98: 'PENTHOUSE TERMINAL #00\nORIGIN: HOME & HOME SHOWROOM',
  100: 'EXIT DOOR → SATURDAY\nWAIT BY THE LAMP',
});

/** Plasserer by-arkivets fysiske spor (plakett, blåkopi eller CRT-terminal) i riktig by-nivå. */
export function placeCityArchive(level, depth, start, exitRow) {
  const rec = ARCHIVE_BY_DEPTH.get(depth);
  if (!rec) return null;
  const reach = reachableCells(level, start[0] + 0.5, start[1] + 0.5);
  const startFloor = floorAt(level, start[0], start[1]);
  // På nivå 3 (T-banen) ligger sporet 1,4 m under perrongen i en mørk tunnel: hold plaketten på avgangsperrongen/forhallen!
  const maxX = depth === 3 ? Math.min(34, level.w - SEAM.S - 2) : level.w - SEAM.S - 2;
  const targetX = depth === 3 ? Math.min(start[0] + 10, maxX - 2) : level.w * 0.45;
  const targetZ = exitRow != null ? (start[1] + exitRow + 1) * 0.5 : start[1];
  const cells = [];
  for (let z = 2; z < level.h - 2; z++) {
    for (let x = SEAM.S + 1; x <= maxX; x++) {
      const i = z * level.w + x;
      if (!reach[i] || level.tiles[i] !== TILE.FLOOR) continue;
      if (Math.abs(floorAt(level, x, z) - startFloor) > 0.25) continue;
      const dist = Math.hypot((x - targetX) * 0.65, z - targetZ);
      cells.push([x, z, dist]);
    }
  }
  cells.sort((a, b) => a[2] - b[2]);

  if (rec.kind === 'terminal') {
    // Gjenbruk en eksisterende PC hvis det finnes en, ellers sett ut en skrivebords-PC på et bord/gulv.
    const existing = level.objects.find((o) => (o.id === 'pc' || o.id === 'laptop') && reach[o.z * level.w + o.x] && !o.moment && !o.gate);
    if (existing) {
      existing.cityArchive = rec.id;
      return existing;
    }
    for (const [x, z] of cells) {
      if (objectsAt(level, x, z).length) continue;
      const desk = { id: 'table', x, z, rot: 0 };
      const pc = { id: 'pc', x, z, rot: 0, cityArchive: rec.id };
      if (objectFits(level, desk, [...level.objects, desk]) && objectFits(level, pc, [...level.objects, desk, pc])) {
        level.objects = [...level.objects, desk, pc];
        return pc;
      }
    }
  }

  if (rec.kind === 'plaque') {
    const DIRS = [[0, -1, 0], [1, 0, 1], [0, 1, 2], [-1, 0, 3]];
    for (const [x, z] of cells) {
      if (objectsAt(level, x, z).length) continue;
      for (const [dx, dz, rot] of DIRS) {
        if (getTile(level, x + dx, z + dz) !== TILE.WALL) continue;
        const plaque = { id: 'cityplaque', x, z, rot, cityArchive: rec.id };
        if (objectFits(level, plaque, [...level.objects, plaque])) {
          level.objects = [...level.objects, plaque];
          return plaque;
        }
      }
    }
  }

  if (rec.kind === 'blueprint') {
    // Prøv først et ledig bord, ellers flatt på gulvet.
    const tables = level.objects.filter((o) => OBJECTS[o.id]?.surface && reach[o.z * level.w + o.x] && objectsAt(level, o.x, o.z).length === 1);
    for (const tb of tables) {
      const bp = { id: 'cityblueprint', x: tb.x, z: tb.z, rot: tb.rot, cityArchive: rec.id };
      if (objectFits(level, bp, [...level.objects, bp])) {
        level.objects = [...level.objects, bp];
        return bp;
      }
    }
    for (const [x, z] of cells) {
      if (objectsAt(level, x, z).length) continue;
      const bp = { id: 'cityblueprint', x, z, rot: 0, cityArchive: rec.id };
      if (objectFits(level, bp, [...level.objects, bp])) {
        level.objects = [...level.objects, bp];
        return bp;
      }
    }
  }
  return null;
}

/** Plasserer et skjult UV-arkitektmerke på en synlig vegg nær starten av utvalgte nivåer. */
export function placeUvMark(level, depth, start) {
  const text = UV_MARKS[depth];
  if (!text) return null;
  const reach = reachableCells(level, start[0] + 0.5, start[1] + 0.5);
  const DIRS = [[0, -1, 0], [1, 0, 3], [0, 1, 2], [-1, 0, 1]];
  const cands = [];
  for (let z = 2; z < level.h - 2; z++) {
    for (let x = SEAM.S + 1; x < level.w - SEAM.S - 1; x++) {
      const i = z * level.w + x;
      if (!reach[i] || level.tiles[i] !== TILE.FLOOR || objectsAt(level, x, z).length) continue;
      const d = Math.hypot(x - start[0], z - start[1]);
      if (d < 2 || d > 16) continue;
      cands.push([x, z, Math.abs(d - 6)]);
    }
  }
  cands.sort((a, b) => a[2] - b[2]);
  for (const [x, z] of cands) {
    for (const [dx, dz, rot] of DIRS) {
      if (getTile(level, x + dx, z + dz) !== TILE.WALL) continue;
      const mark = { id: 'uvmark', x, z, rot, uvText: text };
      if (objectFits(level, mark, [...level.objects, mark])) {
        level.objects = [...level.objects, mark];
        return mark;
      }
    }
  }
  return null;
}
