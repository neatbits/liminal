// Verteksene til betongbyen (world/flight-city-mesh.js): byggene, trommene, skallene, det som står i gatene og bakken, som typede
// arrayer. Ren logikk, så den kan gå i en bakgrunnstråd (world/city-worker.js): 0,1–0,2 s for byen rundt et Noclip-område.
import { CITY, cityIndex, groundRects } from './flight-city.js';
import { streetProps, streetShift } from './city-streets.js';
import { addStreetProps } from './city-street-mesh.js';
import { addDrum, addLathe } from './flight-city-lathe.js';
import { addShell } from './city-shell.js';

const GROUND = 1600; // m: gatene ut til alle kanter
const NAMES = ['position', 'normal', 'aLocal', 'aSize', 'aKey'];

/**
 * Bygger verteksene: posisjon, normal, aLocal (punktet i byggets mål), aSize og aKey (id, rad, del), i Float32Array-er som dobles
 * ved behov. Byen rundt et Noclip-område har millioner av tall: i vanlige lister (push) tok det 100–150 ms på hovedtråden.
 */
class Lists {
  constructor() {
    this.count = 0;
    this.cap = 1 << 14;
    this.arrays = NAMES.map(() => new Float32Array(this.cap * 3));
    this.index = []; // også fylt direkte (world/flight-city-lathe.js, city-street-mesh.js)
  }

  vertex(p, n, local, size, key) {
    if (this.count === this.cap) {
      this.cap *= 2;
      this.arrays = this.arrays.map((a) => { const b = new Float32Array(this.cap * 3); b.set(a); return b; });
    }
    const [ap, an, al, as, ak] = this.arrays, o = this.count * 3;
    ap[o] = p[0]; ap[o + 1] = p[1]; ap[o + 2] = p[2];
    an[o] = n[0]; an[o + 1] = n[1]; an[o + 2] = n[2];
    al[o] = local[0]; al[o + 1] = local[1]; al[o + 2] = local[2];
    as[o] = size[0]; as[o + 1] = size[1]; as[o + 2] = size[2];
    ak[o] = key[0]; ak[o + 1] = key[1]; ak[o + 2] = key[2];
    return this.count++;
  }

  quad(a, b, c, d) {
    this.index.push(a, b, c, a, c, d);
  }

  /** { arrays: { navn → Float32Array }, index, sphere: [x, y, z, r] } – tettpakket; kula ligger rundt alt. */
  pack() {
    const arrays = Object.fromEntries(NAMES.map((name, i) => [name, this.arrays[i].slice(0, this.count * 3)]));
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    arrays.position.forEach((v, i) => {
      lo[i % 3] = Math.min(lo[i % 3], v);
      hi[i % 3] = Math.max(hi[i % 3], v);
    });
    const sphere = [...lo.map((v, k) => (v + hi[k]) / 2), Math.hypot(...lo.map((v, k) => hi[k] - v)) / 2];
    return { arrays, index: new (this.count > 65535 ? Uint32Array : Uint16Array)(this.index), sphere };
  }
}

// Sidene av en boks: normalen og de fire hjørnene (andeler av boksen, mot klokka sett utenfra).
const FACES = [
  [[1, 0, 0], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]]],
  [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]],
  [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]],
  [[0, 0, -1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]],
  [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]],
  [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
];

/**
 * inward: x-retningen inn mot salen for kledningen rundt gangene (den siden tegnes ikke uten gap: den ville stengt gangen);
 * gap: [y0, y1, z0, z1] – åpningen for selve skjøtgangen i kledningen rundt naboene i Noclip; resten av siden lukkes helt
 * fra bunn til topp så man aldri ser inn i naboen eller en svevende vegg utenfor rommets z-område.
 * Et tårn fra gatene opp til et rom (kind 1) får ikke tak: rommet er etasjen over, og taket ville dekket bunnen av bassengene.
 */
function addBox(out, [x0, y0, z0, x1, y1, z1, kind], id, inward = 0, gap = null) {
  const open = kind === 1 && y0 <= CITY_GROUND.y;
  const half = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2];
  const centre = [x0 + half[0], y0 + half[1], z0 + half[2]];
  const key = [id, kind, kind];
  const emit = (n, corners, ay0, ay1, az0, az1) => {
    const v = corners.map(([a, b, c]) => {
      const p = [a ? x1 : x0, b ? ay1 : ay0, c ? az1 : az0];
      return out.vertex(p, n, p.map((q, k) => q - centre[k]), half, key);
    });
    out.quad(...v);
  };
  for (const [n, corners] of FACES) {
    if (open && n[1] === 1) continue;
    if (n[1] === -1 && y0 <= CITY_GROUND.y) continue; // bygg som står på bakken trenger ikke bunnflate
    const side = inward && n[0] === inward;
    if (!side) {
      emit(n, corners, y0, y1, z0, z1);
      continue;
    }
    if (!gap) continue;
    const cz0 = Math.max(z0, Math.min(z1, gap[2]));
    const cz1 = Math.max(z0, Math.min(z1, gap[3]));
    const cy0 = Math.max(y0, Math.min(y1, gap[0]));
    const cy1 = Math.max(y0, Math.min(y1, gap[1]));
    if (cz0 > z0) emit(n, corners, y0, y1, z0, cz0);
    if (z1 > cz1) emit(n, corners, y0, y1, cz1, z1);
    if (cz1 > cz0 && cy0 > y0) emit(n, corners, y0, cy0, cz0, cz1);
    if (cz1 > cz0 && y1 > cy1) emit(n, corners, cy1, y1, cz0, cz1);
  }
}

const CITY_GROUND = { y: 0 }; // trommene måler høyden fra gatene (som i vindusutsikten)

/** Byen (world/flight-city.js cityLayout) som { arrays: { position, normal, aLocal, aSize, aKey }, index }. */
export function cityArrays(city) {
  CITY_GROUND.y = city.ground;
  const out = new Lists();
  // Kledningen rundt gangene (world/flight-city.js: tårnkropp fra 0 og opp, ved x = 0 eller ved kanten i øst): siden mot salen står åpen.
  // Kledningen rundt naboene i Noclip (world/city-around.js) har siden mot rommet åpen (b.open).
  city.boxes.forEach((b, i) => addBox(out, b, i, b.open ?? (b[6] === 1 && b[1] === 0 ? (b[0] <= 0 ? 1 : -1) : 0), b.gap));
  city.drums.forEach((d, i) => addDrum(out, d, Math.round(d[0] * 7 + d[1] * 13) % 997, city.ground));
  (city.lathes ?? []).forEach((l, i) => addLathe(out, l, 900 + i)); // kjøletårnet man står inne i (gen/city-cooling.js)
  if (city.shell) addShell(out, city.shell, 991); // rommets egen utside (world/city-shell.js)
  const idx = cityIndex(city);
  addStreetProps(out, streetProps(idx, city, CITY.PITCH), city.ground);
  // Gatene males i (x, z) forskjøvet til den store byen (city.origin), så de går mellom byggene.
  const [sx, sz] = streetShift(city.origin, CITY.PITCH);
  const [cx, cz] = [CITY.PITCH[0] * 2, CITY.PITCH[1] * 2];
  const gSpan = Math.max(GROUND, (city.reach ?? CITY.REACH) * 1.5);
  const g = (x, z) => out.vertex([x, city.ground, z], [0, 1, 0], [x + sx, city.ground, z + sz], [1, 1, 1], [0, 0, 4]);
  for (const [x0, z0, x1, z1] of groundRects([cx - gSpan, cz - gSpan, cx + gSpan, cz + gSpan], city.holes)) out.quad(g(x0, z1), g(x1, z1), g(x1, z0), g(x0, z0));
  return out.pack();
}
