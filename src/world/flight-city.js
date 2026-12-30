// Betongbyen under flyturen (gen/flight.js, level.flight): den samme byen man ser gjennom vinduene i betongsalene (core/window-views.js
// `concrete`) – store blokker og runde tårn av trinnvise trommer, 44–108 m høye fra gatene – men bygget, så man kan fly mellom dem.
// Byggene står i et rutenett av tomter (PITCH) med tilfeldig størrelse; rundt salene og langs veien de røde lysene viser (flight.route)
// er de lave, så det blir en dal mellom høye blokker å fly i, og ellers reiser de seg over salene. Tvers over byen mellom salene står
// muren (flight.ridge): tårnskiver med sprekker for smale for vingene, og ett gap med to gangbroer over. Ved kløften står et rundt tårn
// med en gangbro bort til muren (man flyr under den). Salene står på hvert sitt tårn som går ned til gatene, med tak over, balkongen har
// en plate under, og rullebanen er taket på en lang blokk. Utseendet: world/flight-city-mesh.js. Ren logikk.

import { furnishRoofs, pickPads } from './flight-city-roofs.js';
import { addCityLandmarks, addCoolingTower, addRadioTowers, CONCRETE_DRUM } from './flight-city-landmarks.js';
import { CORRIDOR } from './city-streets.js';

export const CITY = Object.freeze({
  PITCH: [34, 42], // m mellom tomtene (x, z), som i vindusutsikten
  REACH: 600, // m ut fra midten av nivået
  CLEAR: 6, // m fri luft rundt salene, balkongen og rullebanen
  NEAR: 26, // m: så nær kartet holder byggene seg lave
  LOW: -8, // m: så høyt de lave byggene når (under salene)
  VALLEY: 24, // m: så nær veien holder byggene seg lave
  SLOT: 2.6, // m: sprekkene mellom skivene i muren (vingene er 7 m)
  BUCKET: 24, // m: rutene byggene sorteres i (for å finne dem raskt)
});

// Kvelden og natta (nivåene man går i byen, gen/city-levels.js, følger døgnet i Noclip): byen mørkner med himmelen, sola blir borte,
// og mange flere vinduer er tent (lit). Flyturen er dag.
/** Disen over byen (som betongsalenes tåke, core/themes-more.js): nivåene man går i byen har den uansett tema (view3d/look.js). */
export const CITY_HAZE = '#c2ada3';
// Byen er tom: bare et vindu her og der er tent, også om natta.
export const CITY_DUSK = Object.freeze({ day: 0.035, lit: 0.07, dark: 0.3 }); // andelen tente vinduer om natta (day: som vindusutsikten)

/**
 * Hvor lys byen er under himmelen sky (core/windows.js skyOf): { light (gangen med fargen), sunW (sola), night (0–1), lit }.
 * Dagen er 1 og sol; skumringen mørkere og med lav sol; natta bare himmellys og tente vinduer.
 */
export function cityDaylight(sky) {
  const sun = sky?.sun;
  const day = Math.min(1, (sky?.power ?? 1.15) / 1.05);
  const night = sun ? Math.min(1, Math.max(0, (0.35 - sun.elev) / 0.35)) * 0.7 : 1;
  return {
    light: Math.max(CITY_DUSK.dark, day * (sun ? 1 : 0.7)),
    sunW: sun ? Math.min(1, sun.strength / 0.55) : 0,
    night,
    lit: CITY_DUSK.day + (CITY_DUSK.lit - CITY_DUSK.day) * night,
  };
}

/** Disen og himmelen over byen (view3d/fog-light.js ganger tåkefargen med den): mørk og blå om natta. [r, g, b]. */
export function cityFog(sky) {
  const d = cityDaylight(sky);
  const k = 0.25 + 0.75 * d.light;
  const c = parseInt((sky?.light ?? '#ffffff').slice(1), 16);
  return [(c >> 16) & 255, (c >> 8) & 255, c & 255].map((v) => (v / 255) * k);
}

/** Et tall i [0, 1) fra to heltall (samme hver gang). */
function hash(a, b) {
  let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const grow = ([x0, z0, x1, z1], m) => [x0 - m, z0 - m, x1 + 1 + m, z1 + 1 + m]; // ruter → meter, med margin
const hits = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

/** Avstanden fra (x, z) til veien [[x, z, …], …] (m). */
function fromRoute(route, x, z) {
  let best = Infinity;
  for (let i = 0; i < route.length - 1; i++) {
    const [[ax, az], [bx, bz]] = [route[i], route[i + 1]];
    const [dx, dz] = [bx - ax, bz - az];
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(ax + dx * u - x, az + dz * u - z));
  }
  return best;
}

/** Muren: skiver langs z fra den ene enden av byen til den andre, med smale sprekker, bare åpen i gapet – og to gangbroer over gapet. */
function ridgeBoxes(boxes, [rx0, rx1, g0, g1, top], ground, [z0, z1]) {
  for (let z = z0, n = 0; z < z1; n++) {
    const k = [1, 2, 3, 4].map((s) => hash(n * 11 + s, 4091 + s * 17));
    let end = z + 18 + 16 * k[0];
    if (end > g0 && z < g1) { // gapet
      if (z < g0) end = g0;
      else {
        z = g1;
        continue;
      }
    }
    const [x0, x1, y1] = [rx0 + 3 * k[1], rx1 - 3 * k[2], top - 40 * k[3]];
    boxes.push([x0, ground, z, x1, y1, end, 0]);
    if (k[3] > 0.5 && end - z > 10) boxes.push([x0 + 3, y1, z + 3, x1 - 3, y1 + 6 + 8 * k[0], end - 3, 0]); // et trinn på toppen (ikke på de smale)
    z = end + (end === g0 ? g1 - g0 : CITY.SLOT);
  }
  for (const y of [30, 54]) boxes.push([rx0 + 3, y, g0 - 2, rx1 - 3, y + 2.5, g1 + 2, 2]);
}

/**
 * Byen for flyturen: { boxes: [[x0, y0, z0, x1, y1, z1, kind]], drums: [[x, z, r, y0, y1, tank?]], ground, warn } – kind 0 bygg, 1 tårnet
 * under en sal, 2 tak, plater og gangbroer (uten vinduer), 5 ting på takene (world/flight-city-roofs.js, som også gir vanntankene og
 * varsellysene i warn: [[x, y, z]], og takene man kan lande på i pads: [[x0, z0, x1, z1, høyde]]). size: [w, h] for kartet (m).
 * Nivåene man går i byen (gen/city-levels.js) har ikke fly, rute eller saler: keep (ruter uten bygg) og blocks (egne bokser).
 */
export function cityLayout(flight, [w, h]) {
  const { ground, roof, halls = [], launch, landing, tower, ridge, route = [], rooftop, keep: spare = [], blocks = [] } = flight;
  const boxes = [];
  const drums = [];
  const keep = [...halls, launch, landing, rooftop?.rect, ...spare].filter(Boolean).map((r) => grow(r, CITY.CLEAR));
  const near = [-CITY.NEAR, -CITY.NEAR, w + CITY.NEAR, h + CITY.NEAR];
  const wall = ridge ? [ridge[0] - 4, -Infinity, ridge[1] + 4, Infinity] : null;
  const [tx, tz, tr] = tower ?? [0, 0, -Infinity];
  const [px, pz] = CITY.PITCH;
  const [cx, cz] = [w / 2, h / 2];
  // origin: der kartet står i en større by (Noclip: områdene på rad, world/city-around.js). Kvartalene ligger fast i den, så to
  // områder ved siden av hverandre får de samme husene.
  const [ox, oz] = flight.origin ?? [0, 0];
  const reach = flight.reach ?? CITY.REACH;
  for (let iz = Math.floor((cz + oz - reach) / pz); iz <= Math.ceil((cz + oz + reach) / pz); iz++) {
    for (let ix = Math.floor((cx + ox - reach) / px); ix <= Math.ceil((cx + ox + reach) / px); ix++) {
      const k = [1, 2, 3, 4, 5, 6].map((s) => hash(ix * 7 + s, iz * 13 + s * 31));
      // Byggene holder seg bak fortauet (world/city-streets.js): så bredt kan de være, og så langt kan de flytte seg på tomta.
      const [mx, mz] = [px / 2 - CORRIDOR, pz / 2 - CORRIDOR];
      const [hx, hz, hy] = [8 + (mx - 8) * k[0], Math.min(8 + 5 * k[2], mz), 22 + 32 * k[1]];
      const [jx, jz] = [(k[3] - 0.5) * 2 * Math.min(2.5, mx - hx), (k[4] - 0.5) * 2 * Math.min(2.5, mz - hz)];
      const [x, z] = [(ix + 0.5) * px + jx - ox, (iz + 0.5) * pz + jz - oz];
      const foot = [x - hx, z - hz, x + hx, z + hz];
      if (keep.some((r) => hits(foot, r)) || (wall && hits(foot, wall)) || Math.hypot(x - tx, z - tz) < tr + hx + CITY.CLEAR) continue;
      const low = hits(foot, near) || fromRoute(route, x, z) < CITY.VALLEY + Math.max(hx, hz);
      const lowCap = low ? CITY.LOW : Infinity;
      const top = Math.min(ground + 2 * hy, lowCap);
      if (top < ground + 8) continue;
      if (k[5] > 0.94 && !low && !flight.plane) { // sjeldent hyperbolsk betong-kjøletårn i ytterkanten
        const maxR = Math.min(mx - Math.abs(jx), mz - Math.abs(jz));
        if (addCoolingTower(drums, x, z, maxR, ground, 58 + 26 * k[1])) continue;
      }
      if (k[5] > 0.72) { // et rundt tårn: to eller tre trommer, hver smalere
        let [r, y0, y1] = [Math.min(Math.min(hx, hz) * 0.9 + 2, mx - Math.abs(jx), mz - Math.abs(jz)), ground, Math.min(ground + 2 * hy * (0.55 + 0.25 * k[3]), lowCap)];
        for (let t = 0; t < (k[4] > 0.5 ? 3 : 2) && y1 <= lowCap; t++) {
          drums.push([x, z, r, y0, y1]);
          [y0, y1, r] = [y1, y1 + 2 * hy * 0.18, r * 0.8];
        }
      } else boxes.push([x - hx, ground, z - hz, x + hx, top, z + hz, 0]);
    }
  }
  // Tårnet ved kløften: tre trommer, og en gangbro bort til muren som man flyr under.
  if (tower) [[tr, ground, tower[3] - 12], [tr * 0.8, tower[3] - 12, tower[3] - 5], [tr * 0.62, tower[3] - 5, tower[3]]].forEach(([r, y0, y1]) => drums.push([tx, tz, r, y0, y1]));
  if (ridge) {
    boxes.push([tx + tr - 1, 25, tz - 2, ridge[0] + 2, 27.5, tz + 2, 2]);
    ridgeBoxes(boxes, ridge, ground, [cz - reach, cz + reach]);
  }
  // Salene står på tårn ned til gatene, med tak over; balkongene har en plate under (gulvet er fra 0 til gulvhøyden).
  // Gangene inn og ut stikker ut av salene mot kanten av kartet (x 0 og w): de kles inn, så man ikke ser inn i dem utenfra.
  // Tårnet bare der gatene ligger under gulvet (gårdsrommet, Noclip 77, står på bakken); taket og kledningen ikke når salen er
  // under gata (undergangen, Noclip 44): der er gata taket, og boksene ville stått opp av den.
  const buried = roof <= ground + 0.5;
  const touch = halls.length > 1 && halls[0][2] + 1 >= halls[1][0]; // tilstøtende haller (L38, L95): ingen overlappende takutstikk imellom
  halls.forEach(([x0, z0, x1, z1], k) => {
    const [a, b] = k === 0 ? [0, x1 + 1] : [x0, w];
    if (ground < 0) boxes.push([a, ground, z0, b, 0, z1 + 1, 1]);
    if (buried) return;
    const cTop = Math.max(roof, flight.seamTop?.[k] ?? 0);
    if (cTop > roof + 0.02) {
      // Skjøtgangen (f.eks. trapp/rulletrapp opp, katedral) er høyere enn halltaket: hev gangkledningen og takplaten over
      // skjøten (8 m) så byens takflate aldri skjærer gjennom selve gangen.
      const [ha, hb] = k === 0 ? [8.08, x1 + 1] : [x0, w - 8.08];
      boxes.push(k === 0 ? [0, 0, z0, 8, cTop, z1 + 1, 1] : [w - 8, 0, z0, w, cTop, z1 + 1, 1]);
      boxes.push([k === 0 ? ha : ha - (touch ? 0 : 0.3), roof + 0.08, z0 - 0.3, k === 1 ? hb : hb + (touch ? 0 : 0.3), roof + 0.58, z1 + 1.3, 2]);
      boxes.push([k === 0 ? -0.3 : w - 8, cTop + 0.08, z0 - 0.3, k === 0 ? 8 : w + 0.3, cTop + 0.58, z1 + 1.3, 2]);
    } else {
      // Hallveggen i vest (x0 = 7) og øst (x1 = w − 8) har luft først innenfor (x = 8..w−9), så ytre betongvegg slutter ved x0+1 / x1.
      boxes.push(k === 0 ? [0, 0, z0, Math.min(x0 + 1, 8), roof, z1 + 1, 1] : [Math.max(x1, w - 8), 0, z0, w, roof, z1 + 1, 1]);
      boxes.push([a - (touch && k === 1 ? 0 : 0.3), roof + 0.08, z0 - 0.3, b + (touch && k === 0 ? 0 : 0.3), roof + 0.58, z1 + 1.3, 2]);
    }
  });
  if (launch) boxes.push([launch[0], -0.4, launch[1], launch[2] + 1, 0.02, launch[3] + 1, 2]);
  if (landing) { // rullebanen: taket på en lang blokk ned til gatene
    const [x0, z0, x1, z1] = landing;
    boxes.push([x0 - 1, ground, z0, x1 + 2, 0, z1 + 1, 1]);
  }
  boxes.push(...blocks); // det nivået selv bygger i byen (gen/city-levels.js): tårnene under det, gangbroer, kledning
  drums.push(...(flight.drums ?? [])); // og det runde (bunnen av kjøletårnet, gen/city-cooling.js)
  if (rooftop) { // taket ved den vestre salen: et tårn ned til gatene, og et tak over tårnrommet
    const [[rx0, rz0, rx1, rz1], [hx0, hz0, hx1, hz1], top] = [rooftop.rect, rooftop.house, rooftop.top];
    boxes.push([rx0, ground, rz0, rx1 + 1, 0, rz1 + 1, 1]);
    boxes.push([hx0 - 0.2, top + 0.08, hz0 - 0.2, hx1 + 1.2, top + 0.48, hz1 + 1.2, 2]);
  }
  // lathes: skallene man står inne i (world/flight-city-lathe.js); holes: åpninger i bakken (trappene ned i undergangen, Noclip 44)
  const city = { boxes, drums, ground, lathes: flight.lathes ?? [], holes: flight.holes ?? [] };
  const forbidden = (r) => keep.some((k) => hits(r, k)) || hits(r, near) || (wall && hits(r, wall)) ||
    Math.hypot((r[0] + r[2]) / 2 - tx, (r[1] + r[3]) / 2 - tz) < tr + CITY.CLEAR + 16 ||
    fromRoute(route, (r[0] + r[2]) / 2, (r[1] + r[3]) / 2) < CITY.VALLEY + 16;
  addCityLandmarks(city, { pitch: CITY.PITCH, origin: [ox, oz], centre: [cx, cz], forbidden });
  const pads = flight.plane ? pickPads(city, route, ridge) : []; // tak man kan lande på ute i byen (world/flight-city-roofs.js)
  const bare = new Set(pads);
  const { warn } = furnishRoofs(city, bare);
  warn.push(...addRadioTowers(city, bare));
  // Kjøletårn (CONCRETE_DRUM): rødt varsellys på kanten av de høyeste.
  for (const d of drums) if (d[5] === CONCRETE_DRUM && d[4] - ground > 76 && d[2] > 5) warn.push([d[0] + d[2] * 0.85, d[4] + 0.3, d[1]]);
  // Varsellysene bare i den vanlige byen (CITY.REACH): lenger ut i flyturens store by er det dis, og byen skal være tom og mørk.
  const inCity = (p) => Math.hypot(p[0] - cx, p[2] - cz) <= CITY.REACH;
  warn.splice(0, warn.length, ...warn.filter(inCity));
  // origin og clear: gatene (world/city-streets.js) ligger i den store byen, og ingenting står i gatene der nivået står.
  return { ...city, warn, pads: pads.map((b) => [b[0], b[2], b[3], b[5], b[4]]), centre: [w / 2, h / 2], origin: [ox, oz], clear: keep, shell: flight.shell ?? null, reach };
}

/** Byggene sortert i ruter på BUCKET m: { boxes, drums, ground, at(x, z) → [boks- og tromme-indekser] }. */
export function cityIndex(city) {
  const B = CITY.BUCKET;
  const grid = new Map();
  const add = (x0, z0, x1, z1, item) => {
    for (let z = Math.floor(z0 / B); z <= Math.floor(z1 / B); z++) {
      for (let x = Math.floor(x0 / B); x <= Math.floor(x1 / B); x++) {
        const key = `${x},${z}`;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(item);
      }
    }
  };
  city.boxes.forEach((b) => add(b[0], b[2], b[3], b[5], b));
  city.drums.forEach((d) => add(d[0] - d[2], d[1] - d[2], d[0] + d[2], d[1] + d[2], d));
  return { ...city, at: (x, z) => grid.get(`${Math.floor(x / B)},${Math.floor(z / B)}`) ?? [] };
}

const inBox = (b, x, y, z) => x > b[0] && x < b[3] && y > b[1] && y < b[4] && z > b[2] && z < b[5];
const inDrum = (d, x, y, z) => y > d[3] && y < d[4] && Math.hypot(x - d[0], z - d[1]) < d[2];

/** Er punktet inne i et bygg (eller under gatene)? */
export function cityHit(index, x, y, z) {
  if (y < index.ground) return true;
  return index.at(x, z).some((b) => (b.length === 7 ? inBox(b, x, y, z) : inDrum(b, x, y, z)));
}

/** Det høyeste taket under høyden y i (x, z), eller gatene. */
export function cityTop(index, x, z, y) {
  let top = index.ground;
  for (const b of index.at(x, z)) {
    const over = b.length === 7 ? x > b[0] && x < b[3] && z > b[2] && z < b[5] : Math.hypot(x - b[0], z - b[1]) < b[2];
    if (over && b[4] <= y + 0.3 && b[4] > top) top = b[4]; // toppen: b[4] både for bokser og trommer
  }
  return top;
}

/**
 * Bakken som rektangler [x0, z0, x1, z1] over outer, utenom hullene (også rektangler): rutenettet av alle kantene, og hver celle
 * som ikke ligger i et hull, slått sammen langs x der de henger sammen. Ren hjelp (testes).
 */
export function groundRects(outer, holes = []) {
  const inside = holes.map(([x0, z0, x1, z1]) => [Math.max(x0, outer[0]), Math.max(z0, outer[1]), Math.min(x1, outer[2]), Math.min(z1, outer[3])])
    .filter(([x0, z0, x1, z1]) => x1 > x0 && z1 > z0);
  if (!inside.length) return [outer];
  const xs = [...new Set([outer[0], outer[2], ...inside.flatMap((h) => [h[0], h[2]])])].sort((a, b) => a - b);
  const zs = [...new Set([outer[1], outer[3], ...inside.flatMap((h) => [h[1], h[3]])])].sort((a, b) => a - b);
  const out = [];
  for (let j = 0; j < zs.length - 1; j++) {
    let run = null;
    for (let i = 0; i < xs.length - 1; i++) {
      const [mx, mz] = [(xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2];
      const hole = inside.some(([x0, z0, x1, z1]) => mx > x0 && mx < x1 && mz > z0 && mz < z1);
      if (hole) { if (run) out.push(run); run = null; continue; }
      if (run) run[2] = xs[i + 1];
      else run = [xs[i], zs[j], xs[i + 1], zs[j + 1]];
    }
    if (run) out.push(run);
  }
  return out;
}
