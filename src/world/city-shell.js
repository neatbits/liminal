// Skallet rundt et nivå i byen (world/city-around.js): veggene i et nivå tegnes bare innenfra, så fra et vindu så man andre deler av
// det samme nivået utenfra – en fløy, gangen ut, rommene bak ytterveggen – og rett inn i dem, og videre til nivået ved siden av.
// Skallet er betongfasaden langs kanten av kartet og et tak over det hele, i høyden top. Alle flatene vender ut, så innenfra (der
// man alltid er) synes de aldri, heller ikke gjennom vinduene: de lukker bare nivået for den som ser det utenfra – fra et vindu langs
// fasaden, fra en terrasse eller fra et nabonivå. Terrassene (ruter under åpen himmel, core/sky-cells.js) er ute: ikke noe tak over
// dem og ingen fasade foran dem (der står rommets egne vegger), og heller ingen der gangen går ut av kartet (Noclip: til naboen).
// I Noclip slutter skallet ved skjøtene (span): bak dem tegner naboen gangen, med sin kledning, og hullet i byen der naboen står
// begynner der (view3d/zone-clip.js) – et tak videre ut ville forsvunnet i hullet, og der naboen er lavere sto det en sprekk.
// Tegnes som en del av byen (world/flight-city-mesh.js, med fasaden til tårnene). Ren logikk.
import { TILE } from '../core/level.js';
import { storeyCount, storeyLevel } from '../core/storeys.js';
import { skyCell } from '../core/sky-cells.js';

const BOTTOM = -0.05; // toppen av tårnet under nivået (world/city-around.js)

/** Ruter under åpen himmel (1) og ruter man går gjennom (2: gulv, trapper, ganger – ikke vegg eller dør) i en etasje. */
export function shellCells(room) {
  const { w, h } = room;
  const out = new Uint8Array(w * h);
  for (let k = 0; k < storeyCount(room); k++) {
    const s = storeyLevel(room, k);
    for (let i = 0; i < w * h; i++) {
      const t = s.tiles[i];
      if (t === TILE.WALL) continue;
      if (skyCell(s, i)) out[i] = 1;
      else if (t !== TILE.DOOR && out[i] !== 1) out[i] = 2;
    }
  }
  return out;
}

/**
 * Skallet: { walls: [[ax, az, bx, bz, nx, nz]] (loddrette flater fra bottom til top, n ut), roofs: [[x0, z0, x1, z1]] (i top),
 * frame, bottom, top }. top: høyden på taket (m over gulvet). frame: [midten, halve målene] som fasaden males etter.
 * span: [x0, x1], kolonnene skallet går over (Noclip: mellom skjøtene); hele kartet ellers.
 */
export function shellOf(room, top, [x0, x1] = [0, room.w], open = null) {
  const { w, h } = room;
  const cells = shellCells(room);
  const solid = (x, z) => cells[z * w + x] === 0;
  const walls = [];
  // Langs kanten: biter av ruter som er vegg eller dør, slått sammen.
  const edge = (from, len, at, out, [nx, nz]) => {
    for (let k = from; k < len;) {
      if (!at(k)) {
        k++;
        continue;
      }
      const k0 = k;
      while (k < len && at(k)) k++;
      walls.push(nx ? [out, k0, out, k, nx, nz] : [k0, out, k, out, nx, nz]);
    }
  };
  edge(x0, x1, (x) => solid(x, 0), 0, [0, -1]);
  edge(x0, x1, (x) => solid(x, h - 1), h, [0, 1]);
  // Ved Noclip-skjøtene (x0 > 0 / x1 < w): ikke legg betongskall der gangen går gjennom skjøten (open eller cells === 2),
  // ellers havner skallet i samme plan som gangveggen og døra og gir kraftig z-fighting.
  const inOpen = (r, z) => r && z >= r[0] && z < r[1];
  edge(0, h, (z) => solid(x0, z) && !inOpen(open?.west, z) && (x0 <= 0 || cells[z * w + x0 - 1] !== 2), x0, [-1, 0]);
  edge(0, h, (z) => solid(x1 - 1, z) && !inOpen(open?.east, z) && (x1 >= w || cells[z * w + x1] !== 2), x1, [1, 0]);
  const roofs = [];
  const fascias = [];
  const fasciaBottom = Math.max(BOTTOM, top - 0.5); // flukter med toppen av terrasseveggen (shellTop = roofOf + 0,5) uten z-fighting
  for (let z = 0; z < h; z++) {
    for (let x = x0; x < x1;) {
      if (cells[z * w + x] === 1) {
        // Lukk glippen (0,5 m) mellom terrasseveggens topp og takplaten langs kanten av terrassen.
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const [nx, nz] = [x + dx, z + dz];
          if (nx < x0 || nx >= x1 || nz < 0 || nz >= h || cells[nz * w + nx] === 1) continue;
          if (dx === 1) fascias.push([x + 1, z, x + 1, z + 1, -1, 0]);
          else if (dx === -1) fascias.push([x, z, x, z + 1, 1, 0]);
          else if (dz === 1) fascias.push([x, z + 1, x + 1, z + 1, 0, -1]);
          else fascias.push([x, z, x + 1, z, 0, 1]);
        }
        x++;
        continue;
      }
      const a = x;
      while (x < x1 && cells[z * w + x] !== 1) x++;
      roofs.push([a, z, x, z + 1]);
    }
  }
  return { walls, fascias, fasciaBottom, roofs, frame: [(x0 + x1) / 2, (BOTTOM + top) / 2, h / 2, (x1 - x0) / 2, (top - BOTTOM) / 2, h / 2], bottom: BOTTOM, top };
}

/** Legger skallet i byens lister (world/flight-city-mesh.js: vertex, quad), med fasaden til tårnene (kind 1) og ren betong (kind 2) på gesims/tak. */
export function addShell(out, { walls, fascias = [], fasciaBottom, roofs, frame, bottom, top }, id) {
  const [cx, cy, cz, hx, hy, hz] = frame;
  const v = (p, n, key) => out.vertex(p, n, [p[0] - cx, p[1] - cy, p[2] - cz], [hx, hy, hz], key);
  const quadWall = ([ax, az, bx, bz, nx, nz], y0, y1, key) => {
    const n = [nx, 0, nz];
    // Mot klokka sett utenfra: fra a til b der (b − a) × opp peker ut.
    const [p, q] = (bx - ax) * nz - (bz - az) * nx > 0 ? [[ax, az], [bx, bz]] : [[bx, bz], [ax, az]];
    out.quad(v([p[0], y0, p[1]], n, key), v([q[0], y0, q[1]], n, key), v([q[0], y1, q[1]], n, key), v([p[0], y1, p[1]], n, key));
  };
  const wallKey = [id, 1, 1];
  const slabKey = [id, 2, 2]; // ren betong uten malte høyblokkvinduer (world/flight-city.js kind 2)
  for (const w of walls) quadWall(w, bottom, top, wallKey);
  for (const f of fascias) quadWall(f, fasciaBottom ?? bottom, top, slabKey);
  for (const [x0, z0, x1, z1] of roofs) {
    const n = [0, 1, 0];
    out.quad(v([x0, top, z1], n, slabKey), v([x1, top, z1], n, slabKey), v([x1, top, z0], n, slabKey), v([x0, top, z0], n, slabKey));
  }
}
