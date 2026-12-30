// Genererer alle flater i rommet som MeshData: gulv, trapper, tak, vegger, basseng, søyler,
// dekker og veggtopper (for oversiktsvisningen). Vegger og søyler bygges per etasje der ruten
// har dekke (se decks.js). Ren logikk – ingen three.js.
import { TILE, getTile, inBounds } from '../core/level.js';
import { buildPillar } from './pillars.js';
import { waterCell } from '../core/pillar-water.js';
import { floorAt, topFloorAt, ceilingAt, edgeHeight, pillarBottom } from '../core/heights.js';
import { MeshData } from './mesher.js';
import { EDGE, edgeShade, edgeShadeAt, cuts } from './edge-shade.js';
import { SIDES, addCaps } from './caps.js';
import { buildSteps, surfaceHeight, stepBreaks, stairWallSpans, rampSide, rampFoot } from './stairs.js';
import { shaftWall, buildShaftWall, buildEntrance } from './shaft-walls.js';
import { holeRing, holeShaft, holeWalls } from './holes.js';
import { getTheme } from '../core/themes.js';
import { isEscalator, escalatorRuns } from '../core/escalators.js';
import { FINISH } from '../core/zones.js';
import { FINISHES } from '../core/finishes.js';
import { openSpans, clipSpans, buildDeck } from './decks.js';
import { seamSpans, hasFloor, hasCeiling } from './seams.js';
import { windowInfo } from '../core/windows.js';
import { cornerShape, sideOpened } from '../core/corners.js';
import { buildCorner, buildPoolCorner } from './corners.js';
import { archShape, buildArch } from './arches.js';
import { wallTextureMap } from './wall-textures.js';
import { mallRoof } from '../core/mall-roof.js';
import { domeCeiling } from './mall-roof.js';
import { isShopfront, shopfrontNormal, shopfronts } from '../core/shopfronts.js';
import { SHOP_INTERIORS, shopInteriorMap } from '../core/shop-interiors.js';
import { outdoorSurfaces } from './outdoor-surfaces.js';
import { skyCell, skyBorder, skyTop } from '../core/sky-cells.js';

const SKY_MARGIN = 8; // ruter: gangene i endene av flyturen (gen/zones.js SEAM.S)

const UP = [0, 1, 0];
const DOWN = [0, -1, 0];
const CEILING_GAIN = 0.5;
const STEP = 1e-6;

/**
 * Gulv eller tak i ruten, delt i S × S – og tettere inntil kanter som stenger, der skyggen er (world/edge-shade.js).
 * @param closes (x, z) → om naboruten «stenger» kanten (vegg, lavere tak, høyere gulv); k: skyggen inntil (EDGE)
 */
function horizontal(mesh, cx, cz, y, S, facingUp, closes, k, gain = 1) {
  // Et utvendig hjørne (bare diagonalen stenger) får punktrekkene inntil seg i begge retninger, som rutene langs veggen:
  // ellers ble skyggen en trekant over en halv rute, med en skjøt mot naboruten.
  const corner = (ox, oz) => k > 0 && closes(cx + ox, cz + oz) && !closes(cx + ox, cz) && !closes(cx, cz + oz);
  const xs = cuts(S, closes(cx - 1, cz) || corner(-1, -1) || corner(-1, 1), closes(cx + 1, cz) || corner(1, -1) || corner(1, 1));
  const zs = cuts(S, closes(cx, cz - 1) || corner(-1, -1) || corner(1, -1), closes(cx, cz + 1) || corner(-1, 1) || corner(1, 1));
  const ao = (x, z) => edgeShade(cx, cz, x, z, closes, k) * gain;
  for (let j = 0; j + 1 < zs.length; j++) {
    for (let i = 0; i + 1 < xs.length; i++) {
      const [x0, x1, z0, z1] = [cx + xs[i], cx + xs[i + 1], cz + zs[j], cz + zs[j + 1]];
      if (facingUp) {
        mesh.quad([x0, y, z0, x0, z0], [x0, y, z1, x0, z1], [x1, y, z1, x1, z1], [x1, y, z0, x1, z0], UP, [
          ao(x0, z0),
          ao(x0, z1),
          ao(x1, z1),
          ao(x1, z0),
        ]);
      } else {
        mesh.quad([x0, y, z0, x0, z0], [x1, y, z0, x1, z0], [x1, y, z1, x1, z1], [x0, y, z1, x0, z1], DOWN, [
          ao(x0, z0),
          ao(x1, z0),
          ao(x1, z1),
          ao(x0, z1),
        ]);
      }
    }
  }
}

/**
 * Sider der denne ruten står høyere enn naboen (hevet gulv, trappevanger): loddrette flater
 * fra naboens overflate opp til vår, vendt mot naboen. Kanten deles der trinn skifter høyde.
 */
function cliffs(mesh, level, cx, cz, s, L, R) {
  const nx = cx + s.dx;
  const nz = cz + s.dz;
  if (rampSide(mesh, level, cx, cz, nx, nz, s, L, R)) return;
  const cuts = [0, 1, ...stepBreaks(level, cx, cz, L, R), ...stepBreaks(level, nx, nz, L, R)].sort((a, b) => a - b);
  const at = (f) => [L[0] + (R[0] - L[0]) * f, L[1] + (R[1] - L[1]) * f];
  const n = [-s.n[0], 0, -s.n[2]];
  for (let k = 0; k < cuts.length - 1; k++) {
    const [a, b] = [cuts[k], cuts[k + 1]];
    if (b - a < 1e-6) continue;
    const [mx, mz] = at((a + b) / 2);
    const mine = surfaceHeight(level, cx, cz, mx - s.dx * 1e-3, mz - s.dz * 1e-3);
    const theirs = surfaceHeight(level, nx, nz, mx + s.dx * 1e-3, mz + s.dz * 1e-3);
    if (mine <= theirs + 2e-3) continue; // målt 1 mm inn på hver side: en rampe stiger litt på de 2 mm (ekte kanter er minst 1 dm)
    const [ax, az] = at(a);
    const [bx, bz] = at(b);
    // Vendt mot naboen: motsatt omløp av veggene sett innenfra.
    const u = (x, z) => x * s.ux + z * s.uz;
    mesh.wall(bx, bz, ax, az, n, u(bx, bz), u(ax, az), theirs, mine, [1, 1], { bottom: true, top: false }, theirs);
  }
}

/**
 * @param field lysfelt (createLightField)
 * @returns {{ floor, ceiling, wall, basin, tileFloor, tileWall, caps, mass }} MeshData per materialgruppe
 *          (caps = topp på vegger mot rom, mass = topp på massiv vegg).
 *          Selve vannflaten bygges i world/water/.
 */
export function buildSurfaces(level, field, { subdivide } = {}) {
  const roof = mallRoof(level);
  const sky = outdoorSurfaces(level); // utendørs temaer (world/outdoor-surfaces.js), ellers null
  const shops = shopInteriorMap(level);
  // Rutene i en butikkfasade → taket i butikken bak: fasaden opp dit bygges av world/shopfronts.js, så her bygges bare veggen over.
  const shopDoors = new Map(shopfronts(level).flatMap((s) => Array.from({ length: s.x1 - s.x0 + 1 }, (_, k) =>
    [s.z * level.w + s.x0 + k, ceilingAt(level, s.x0 + k, s.z - s.n)])));
  const wallUV = wallTextureMap(level);
  const { wall2, base } = getTheme(level.theme).surfaces;
  const look = { split: !!wall2, skirt: base?.h ?? 0 }; // vegg langs trapper (stairWallSpans)
  const out = {
    ...Object.fromEntries(SHOP_INTERIORS.flatMap((_, style) =>
      ['Floor', 'Wall', 'Ceiling'].map(surface => [`shop${surface}_${style}`, new MeshData(field)]))),
    floor: new MeshData(field),
    ceiling: new MeshData(field),
    wall: new MeshData(field),
    tileFloor: new MeshData(field),
    // Belegg med eget gulv (core/finishes.js floor: idrettsgulvet, gresset): én flate per belegg.
    ...Object.fromEntries(FINISHES.filter((f) => f.floor).map((f) => [`finishFloor_${f.value}`, new MeshData(field)])),
    tileWall: new MeshData(field),
    houseFloor: new MeshData(field), // inne i husene i landskapet
    houseWall: new MeshData(field),
    houseCeiling: new MeshData(field),
    basin: new MeshData(field),
    caps: new MeshData(null),
    mass: new MeshData(null),
  };
  let open = 0;
  for (const t of level.tiles) if (t !== TILE.WALL) open++;
  const S = subdivide ?? (open > 5000 ? 1 : 2);  const isWall = (x, z) => getTile(level, x, z) === TILE.WALL;
  // Hjørneskygge: et hull til en stige er vegg for kollisjonen, men gulvet rundt det fortsetter.
  const shades = (x, z) => isWall(x, z) && !level.seams?.hole.has(z * level.w + x);
  // Formede hjørner (world/corners.js) skygges med de samme reglene som horizontal() under, så
  // gulvet og taket i hjørneruten glir over i naborutene uten skjøt.
  const cornerShade = ({ fy, cy }) => ({
    S,
    floor: { ao: (x, z) => edgeShadeAt(x, z, (a, b) => isWall(a, b) || topFloorAt(level, a, b) > fy + 0.01, EDGE.FLOOR), edge: 1 - EDGE.FLOOR, full: 1 },
    ceiling: {
      ao: (x, z) => edgeShadeAt(x, z, (a, b) => isWall(a, b) || ceilingAt(level, a, b) < cy - STEP, EDGE.CEILING) * CEILING_GAIN,
      edge: (1 - EDGE.CEILING) * CEILING_GAIN,
      full: CEILING_GAIN,
    },
  });

  const escLow = new Map();
  for (const r of escalatorRuns(level)) for (let t = 0; t < r.length; t++) for (let s = 0; s < r.width; s++) {
    escLow.set(Math.floor(r.origin[1] + r.dir[1] * (t + 0.5) + (r.dir[0] ? s + 0.5 : 0)) * level.w + Math.floor(r.origin[0] + r.dir[0] * (t + 0.5) + (r.dir[0] ? 0 : s + 0.5)), r.low);
  }
  for (let cz = 0; cz < level.h; cz++) {
    for (let cx = 0; cx < level.w; cx++) {
      const t = getTile(level, cx, cz);
      // Skrå/avrundet hjørne (core/corners.js): veggkile, åpnet veggrute eller avrundet bassengkant.
      const shape = t === TILE.WALL || t === TILE.FLOOR || t === TILE.WATER ? cornerShape(level, cx, cz) : null;
      const hole = level.seams?.hole.get(cz * level.w + cx); // rundt hull til en stige (core/ladders.js)
      if (hole) {
        holeRing(out.floor, cx, cz, hole.y, hole.r, true);
        horizontal(out.ceiling, cx, cz, ceilingAt(level, cx, cz), S, false, () => false, 0, CEILING_GAIN); // taket over hullet: denne etasjens
        const tiled = level.finish[cz * level.w + cx] === FINISH.TILES;
        holeWalls(tiled ? out.tileWall : out.wall, cx, cz, hole.y, ceilingAt(level, cx, cz), SIDES, shades, wallUV);
      }
      const hatch = level.seams?.hatch.get(cz * level.w + cx);
      if (hatch) (holeRing(out.ceiling, cx, cz, hatch.y0, hatch.r, false), holeShaft(out.wall, cx, cz, hatch.r, hatch.y0, hatch.y1));
      if (t === TILE.WALL) {
        if (shape) buildCorner(shape, { floor: out.floor, ceiling: out.ceiling, wall: out.wall }, [{ lo: shape.fy, hi: shape.cy, base: shape.fy }], wallUV, cornerShade(shape));
        sky?.ghostFaces(out.wall, cx, cz); // skuret rundt gangen i Noclip, sett utenfra (world/outdoor-surfaces.js)
        continue;
      }
      const fy = floorAt(level, cx, cz);
      const cy = ceilingAt(level, cx, cz);
      const wet = waterCell(level, cx, cz);
      const vBase = wet ? 0 : fy; // gulvlisten står på bassengkanten
      // Flislagte ruter (bad o.l.) får egne gulv- og veggflater med flismaterialene.
      const tiled = t !== TILE.WATER && level.finish[cz * level.w + cx] === FINISH.TILES;
      const style = shops[cz * level.w + cx] - 1;
      // Landskapet: inne i et hus egne flater; utendørs er belegget stien, og veggene er husenes kledning.
      const outside = sky?.open(cz * level.w + cx);
      const inside = sky && !outside;
      const finish = level.finish[cz * level.w + cx];
      const own = FINISHES[finish]?.floor ? out[`finishFloor_${finish}`] : null; // belegg med eget gulv
      const floorMesh = inside ? out.houseFloor : style>=0 ? out[`shopFloor_${style}`] : tiled ? out.tileFloor : own ?? out.floor;
      const wallMesh = inside ? out.houseWall : sky ? out.wall : style>=0 ? out[`shopWall_${style}`] : tiled ? out.tileWall : out.wall;
      const ceilingMesh = inside ? out.houseCeiling : style>=0 ? out[`shopCeiling_${style}`] : out.ceiling;
      if (wet) { if (!shape?.water) horizontal(out.basin, cx, cz, fy, S, true, (x, z) => floorAt(level, x, z) > fy + STEP, EDGE.BASIN); }
      else if (t === TILE.STAIRS) {
        if (!isEscalator(level, cx, cz)) buildSteps(floorMesh, level, cx, cz);
        else {
          const ey = escLow.get(cz * level.w + cx) ?? fy;
          horizontal(floorMesh, cx, cz, ey, S, true, (x, z) => shades(x, z) || (!isEscalator(level, x, z) && topFloorAt(level, x, z) > ey + 0.01), EDGE.FLOOR);
        }
      } else if (!shape && hasFloor(level, cz * level.w + cx)) {
        const closes = (x, z) => shades(x, z) || (!isEscalator(level, x, z) && topFloorAt(level, x, z) > fy + 0.01);
        if (outside && t === TILE.FLOOR) sky.terrainFloor({ grass: out.floor, gravel: out.tileFloor }, cx, cz, (x, z) => shades(x, z) && !sky.border(x, z), EDGE.FLOOR);
        else horizontal(floorMesh, cx, cz, fy, S, true, closes, EDGE.FLOOR);
      }
      // Taket får mindre direkte lys – ellers blir det overeksponert rundt armaturene.
      const lower = (x, z) => isWall(x, z) || ceilingAt(level, x, z) < cy - STEP;
      // En bue har ikke flatt tak: det ville ligget skjult inne i buen og flimret mot toppen av den.
      const arch = t === TILE.DOOR && archShape(level, cx, cz);
      // Under glasskuppelen i kjøpesenteret: taket rundt hullet (world/mall-roof.js).
      if (roof?.mask[cz * level.w + cx]) domeCeiling(ceilingMesh, roof, cx, cz, cy, CEILING_GAIN);
      else if ((!shape || shape.water) && !arch && !outside && hasCeiling(level, cz * level.w + cx)) horizontal(ceilingMesh, cx, cz, cy, S, false, lower, EDGE.CEILING, CEILING_GAIN);
      if (arch) buildArch(wallMesh, arch);
      // Under åpen himmel i flyturen (core/sky-cells.js): veggene herfra står bare opp til takene på salene.
      const airy = skyCell(level, cz * level.w + cx);
      const ownSpans = stairWallSpans(level, cx, cz, openSpans(level, cx, cz, vBase), look);
      const cellSpans = airy ? clipSpans(ownSpans, -Infinity, skyTop(level, cx, cz)) : ownSpans;
      buildEntrance(wallMesh, level, cx, cz); // inngangen til en sjakt i etasjen over
      if (shape) shape.water ? buildPoolCorner(shape, { floor: floorMesh, basin: out.basin, wall: wallMesh }, wallUV, cornerShade(shape)) : buildCorner(shape, { floor: floorMesh, ceiling: ceilingMesh, wall: wallMesh }, cellSpans, wallUV, cornerShade(shape));
      if (t === TILE.PILLAR) {
        const bottom = pillarBottom(level, cx, cz);
        cellSpans.forEach((sp, i) => buildPillar(wallMesh, level, cx, cz, i ? sp.lo : Math.min(sp.lo, bottom), sp.hi, sp.base));
      }
      buildDeck(level, cx, cz, { floorMesh, ceiling: ceilingMesh, wallMesh }, SIDES, S, CEILING_GAIN);

      for (const s of SIDES) {
        const nx = cx + s.dx;
        const nz = cz + s.dz;
        const L = [cx + s.L[0], cz + s.L[1]];
        const R = [cx + s.R[0], cz + s.R[1]];
        const originalU = L[0] * s.ux + L[1] * s.uz;
        const [uL, uR] = wallUV(L, R) ?? [originalU, originalU + 1];
        const seamed = seamSpans(level, cz * level.w + cx, s, cellSpans); // trapperom mellom etasjer
        if (isWall(nx, nz)) {
          if (sky?.border(nx, nz)) continue; // landskapet fortsetter forbi kanten
          // Lufta i flyturen går videre; ved terrassene står vernet langs kanten (core/railings.js); på butikktomta er ytterveggen åpen mot nabolaget.
          if (airy && (level.flight ? skyBorder(level, nx, nz, SKY_MARGIN) : level.storeExterior ? (nx <= 0 || nz <= 0 || nx >= level.w - 1 || nz >= level.h - 1) : !inBounds(level, nx, nz))) continue;
          const spans = outside ? sky.wallSpans(seamed, nx, nz, L, R, fy) : seamed;
          if (isShopfront(level, nx, nz) && shopfrontNormal(level, nx, nz)) {
            // Fasaden går opp til taket i butikken; er taket høyere her (hallen foran, en inngang i fasaden), står veggen over den.
            const top = shopDoors.get(nz * level.w + nx) ?? shopDoors.get(cz * level.w + cx);
            for (const sp of top === undefined ? [] : clipSpans(seamed, top, Infinity)) {
              wallMesh.wall(L[0], L[1], R[0], R[1], s.n, uL, uR, sp.lo, sp.hi, [1, 1], { bottom: false, top: true }, sp.base);
            }
            continue;
          }
          if (level.seams?.hole.has(nz * level.w + nx)) continue; // hullet til en stige (core/ladders.js)
          if (level.openBacks?.has(`${cx},${cz},${s.dx},${s.dz}`)) continue; // trappen ned bak døren (gen/descent-stairs.js)
          // Siden ligger i veggkilen, eller naboveggen er åpnet mot oss: ingen vegg her.
          const nw = cornerShape(level, nx, nz);
          if ((!shape?.water && sideOpened(shape, s.dx, s.dz)) || (!nw?.water && sideOpened(nw, -s.dx, -s.dz))) continue;
          const left = isWall(cx - s.ux, cz - s.uz) ? 1 - EDGE.CORNER : 1; // innvendig hjørne
          const right = isWall(cx + s.ux, cz + s.uz) ? 1 - EDGE.CORNER : 1;
          const thick = shaftWall(level, cx, cz, s);
          if (thick) {
            buildShaftWall(wallMesh, thick, s, spans, uL, uR, [left, right]);
            continue;
          }
          const win = windowInfo(level, nx, nz);
          // Rommets side, eller terrassens side av et vindu ut mot den (through): åpningen går gjennom hele veggen.
          const facing = win && ((win.n[0] === -s.dx && win.n[1] === -s.dz) || (win.through && win.n[0] === s.dx && win.n[1] === s.dz));
          if (facing) {
            // Vindu: vegg under og over åpningen, og smale stykker på sidene av den (karmen).
            const at = (t) => [L[0] + (R[0] - L[0]) * t, L[1] + (R[1] - L[1]) * t];
            for (const sp of [...clipSpans(spans, -Infinity, win.sill), ...clipSpans(spans, win.head, Infinity)]) {
              wallMesh.wall(L[0], L[1], R[0], R[1], s.n, uL, uR, sp.lo, sp.hi, [left, right], undefined, sp.base);
            }
            // Window-basis går motsatt vei av veggstripens L→R (fra terrassen samme vei). Ingen stolper mellom delte glassruter.
            const [wl, wr] = win.n[0] === s.dx && win.n[1] === s.dz ? [win.right, win.left] : [win.left, win.right];
            for (const [t0, t1] of [[0, wr], [1 - wl, 1]].filter(([a, b]) => b - a > 1e-6)) {
              const [A, B] = [at(t0), at(t1)];
              for (const sp of clipSpans(spans, win.sill, win.head)) wallMesh.wall(A[0], A[1], B[0], B[1], s.n, uL + t0, uL + t1, sp.lo, sp.hi, [1, 1], { bottom: false, top: false }, sp.base);
            }
            continue;
          }
          for (const sp of spans) wallMesh.wall(L[0], L[1], R[0], R[1], s.n, uL, uR, sp.lo, sp.hi, [left, right], rampFoot(level, cx, cz, sp, L, R), sp.base);
          continue;
        }
        // Lavere tak hos naboen (døråpning, annen takhøyde): vegg fra deres tak opp til vårt. Utendørs er det ikke noe tak:
        // bare veggen over døra i et hus, opp til takfoten.
        const spans = seamed;
        const ncy = ceilingAt(level, nx, nz);
        const header = outside ? sky.headerTop(nx, nz) : cy;
        // Mot en inngang i en butikkfasade: fasaden går opp til taket i butikken, og over den står veggen (opp til vårt tak) –
        // også når inngangen har høyere tak enn butikken (ellers en åpen sjakt over fasaden).
        const shopTop = shopDoors.get(nz * level.w + nx);
        const from = shopTop === undefined ? ncy : shopTop;
        if (header !== null && from < header - STEP) {
          for (const sp of clipSpans(outside ? sky.wallSpans(spans, nx, nz, L, R, fy) : spans, from, header)) {
            wallMesh.wall(L[0], L[1], R[0], R[1], s.n, uL, uR, sp.lo, sp.hi, [1, 1], { bottom: false, top: true }, sp.base);
          }
        }
        const ns = cornerShape(level, nx, nz);
        const openPool = shape?.water && sideOpened(shape, s.dx, s.dz);
        if ((wet && !openPool) || (openPool && shape.own === TILE.FLOOR)) {
          const by = shape?.water ? shape.wy : fy;
          const nfy = ns?.water && ns.own === TILE.FLOOR && sideOpened(ns, -s.dx, -s.dz) ? ns.wy : waterCell(level, nx, nz) ? floorAt(level, nx, nz) : Math.min(0, edgeHeight(level, nx, nz, -s.dx, -s.dz));
          if (nfy > by + STEP) out.basin.wall(L[0], L[1], R[0], R[1], s.n, uL, uR, by, nfy, [1, 1], { bottom: true, top: false });
        }
        if (!isEscalator(level, cx, cz) && !(openPool && shape.own === TILE.FLOOR) && !sky?.smooth(cx, cz, nx, nz)) cliffs(wallMesh, level, cx, cz, s, L, R);
      }
    }
  }
  addCaps(level, out);
  return out;
}
