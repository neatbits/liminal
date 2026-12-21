// Monumentale brutalistiske landemerker og tom infrastruktur i betongbyen (world/flight-city.js):
// 1. Steppede betong-kjøletårn (hyperbolske trommestabler uten vinduer, tagg CONCRETE_DRUM = 2).
// 2. Tvillingtårn forbundet høyt oppe med tunge betongbjelker og trappeformede konsoller/buer.
// 3. Tom, opphøyd betong-viadukt / monorail-bjelke på kraftige T-pilarer langs enkelte gater.
// 4. Høye radio-/parabolmaster på noen av de høyeste takene, med røde varsellys i toppen.
// Alt holder seg utenfor korridorer, saler, flyrute og landingsplasser. Ren logikk.

export const CONCRETE_DRUM = 2; // siste tall i en tromme: massiv betongsylinder uten vinduer (kjøletårn, sokler)

function hash(a, b) {
  let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const hits = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

/**
 * Et hyperbolsk betong-kjøletårn (7 trinnvise trommer, smalest i livet, litt utsvingt i toppen).
 * Returnerer toppen (y) så det kan få varsellys, eller null om det ikke fikk plass.
 */
export function addCoolingTower(drums, x, z, maxR, ground, h) {
  const baseR = Math.min(maxR, 10.5);
  if (baseR < 6.2 || h < 42) return null;
  // Profil: bred sokkel, smalere midje (~68 %), svak utsving i toppen (~79 %).
  const profile = [1.0, 0.9, 0.8, 0.72, 0.68, 0.73, 0.8];
  const step = h / profile.length;
  for (let i = 0; i < profile.length; i++) {
    drums.push([x, z, baseR * profile[i], ground + i * step, ground + (i + 1) * step, CONCRETE_DRUM]);
  }
  return ground + h;
}

/**
 * Tvillingtårn: finner par av høye bygg (kind 0) rett overfor hverandre over en gate, og kobler dem
 * sammen med to tunge betong-gangbroer og trappeformede konsoller/buer under hver ende (høyst 6 par).
 */
function addTwinArches(city, forbidden) {
  const { boxes, ground } = city;
  const tall = boxes.filter((b) => b[6] === 0 && b[4] - ground > 58 && !forbidden([b[0], b[2], b[3], b[5]]));
  const used = new Set();
  let pairs = 0;
  for (let i = 0; i < tall.length && pairs < 6; i++) {
    const a = tall[i];
    if (used.has(a)) continue;
    const acx = (a[0] + a[3]) / 2;
    const acz = (a[2] + a[5]) / 2;
    if (hash(Math.round(acx), Math.round(acz)) > 0.14) continue;
    for (let j = i + 1; j < tall.length; j++) {
      const b = tall[j];
      if (used.has(b)) continue;
      // Sjekk nabo langs X (overlapp i Z) eller langs Z (overlapp i X).
      const gapX = Math.max(b[0] - a[3], a[0] - b[3]);
      const gapZ = Math.max(b[2] - a[5], a[2] - b[5]);
      const ovZ = Math.min(a[5], b[5]) - Math.max(a[2], b[2]);
      const ovX = Math.min(a[3], b[3]) - Math.max(a[0], b[0]);
      const top = Math.min(a[4], b[4]);
      if (gapX > 7 && gapX < 26 && ovZ > 7) {
        const x0 = Math.min(a[3], b[3]) - 0.5;
        const x1 = Math.max(a[0], b[0]) + 0.5;
        const zc = (Math.max(a[2], b[2]) + Math.min(a[5], b[5])) / 2;
        if (forbidden([x0, zc - 3, x1, zc + 3])) continue;
        emitSpanX(boxes, x0, x1, zc, top - 12);
        if (top - ground > 74) emitSpanX(boxes, x0, x1, zc, top - 28);
        used.add(a);
        used.add(b);
        pairs++;
        break;
      } else if (gapZ > 7 && gapZ < 26 && ovX > 7) {
        const z0 = Math.min(a[5], b[5]) - 0.5;
        const z1 = Math.max(a[2], b[2]) + 0.5;
        const xc = (Math.max(a[0], b[0]) + Math.min(a[3], b[3])) / 2;
        if (forbidden([xc - 3, z0, xc + 3, z1])) continue;
        emitSpanZ(boxes, xc, z0, z1, top - 12);
        if (top - ground > 74) emitSpanZ(boxes, xc, z0, z1, top - 28);
        used.add(a);
        used.add(b);
        pairs++;
        break;
      }
    }
  }
}

/** En betong-bue/bjelke langs X mellom to tårn, med trappeformede skråstivere under endene. */
function emitSpanX(boxes, x0, x1, zc, y) {
  boxes.push([x0, y, zc - 1.7, x1, y + 2.6, zc + 1.7, 2]);
  const span = x1 - x0;
  const s1 = Math.min(3.2, span * 0.22);
  const s2 = Math.min(1.6, span * 0.11);
  boxes.push(
    [x0, y - 2.4, zc - 1.3, x0 + s1, y, zc + 1.3, 2],
    [x1 - s1, y - 2.4, zc - 1.3, x1, y, zc + 1.3, 2],
    [x0, y - 5.2, zc - 1.0, x0 + s2, y - 2.4, zc + 1.0, 2],
    [x1 - s2, y - 5.2, zc - 1.0, x1, y - 2.4, zc + 1.0, 2],
  );
}

/** En betong-bue/bjelke langs Z mellom to tårn, med trappeformede skråstivere under endene. */
function emitSpanZ(boxes, xc, z0, z1, y) {
  boxes.push([xc - 1.7, y, z0, xc + 1.7, y + 2.6, z1, 2]);
  const span = z1 - z0;
  const s1 = Math.min(3.2, span * 0.22);
  const s2 = Math.min(1.6, span * 0.11);
  boxes.push(
    [xc - 1.3, y - 2.4, z0, xc + 1.3, y, z0 + s1, 2],
    [xc - 1.3, y - 2.4, z1 - s1, xc + 1.3, y, z1, 2],
    [xc - 1.0, y - 5.2, z0, xc + 1.0, y - 2.4, z0 + s2, 2],
    [xc - 1.0, y - 5.2, z1 - s2, xc + 1.0, y - 2.4, z1, 2],
  );
}

/**
 * Tom, opphøyd betong-viadukt / monorail-bjelke på T-pilarer langs én gatekorridor i horisonten.
 * Holder god avstand til forbudte soner og eksisterende bygg.
 */
function addViaduct(city, { pitch, origin, centre, forbidden }) {
  const { boxes, ground } = city;
  const [px, pz] = pitch;
  const [ox, oz] = origin;
  const [cx, cz] = centre;
  // Prøv 4 gatekorridorer langs Z på hver side av sentrum (~75–160 m unna).
  let placed = 0;
  for (const dir of [-1, 1]) {
    if (placed >= 2) break;
    const baseG = Math.round((cx + ox + dir * 105) / px);
    for (let tryG = 0; tryG < 3; tryG++) {
      const gx = baseG + dir * tryG;
      const vx = gx * px - ox; // rett i midten av gata
      const z0 = cz - 140;
      const z1 = cz + 140;
      const y = ground + 26 + (Math.abs(gx) % 3) * 4;
      if (forbidden([vx - 3.5, z0, vx + 3.5, z1])) continue;
      const blocked = boxes.some((b) => b[6] !== 2 && b[0] < vx + 2.8 && b[3] > vx - 2.8 && b[2] < z1 && b[5] > z0 && b[4] > y - 4);
      if (blocked) continue;
      // Selve viaduktbjelken + to sidekanter (tom bane uten tog).
      boxes.push([vx - 2.2, y, z0, vx + 2.2, y + 1.7, z1, 2]);
      boxes.push([vx - 2.2, y + 1.7, z0, vx - 1.75, y + 2.6, z1, 2]);
      boxes.push([vx + 1.75, y + 1.7, z0, vx + 2.2, y + 2.6, z1, 2]);
      // Kraftige T-pilarer ned til gatene.
      for (let z = z0 + 14; z <= z1 - 14; z += 28) {
        if (Math.abs(((z + oz) % pz + pz) % pz) < 7) continue; // ikke midt i tverrgata
        boxes.push([vx - 0.85, ground, z - 0.85, vx + 0.85, y - 1.2, z + 0.85, 2]);
        boxes.push([vx - 2.1, y - 1.2, z - 1.0, vx + 2.1, y, z + 1.0, 2]);
      }
      placed++;
      break;
    }
  }
}

/** Står det ingenting på taket i høyden top innenfor [x0, z0, x1, z1] (bokser på taket og tromler som vanntankene)? */
function roofFree({ boxes, drums }, top, x0, z0, x1, z1) {
  const on = (y) => Math.abs(y - top) < 1e-6;
  if (boxes.some((o) => (o[6] === 5 || o[6] === 0) && on(o[1]) && o[0] < x1 && o[3] > x0 && o[2] < z1 && o[5] > z0)) return false;
  return !drums.some(([x, z, r, y0]) => on(y0) && x + r > x0 && x - r < x1 && z + r > z0 && z - r < z1);
}

/**
 * Høye radio- og paraboltårn på utvalgte høye tak (utenfor landingsplassene).
 * Returnerer ekstra varsellys-punkter [[x, y, z]] i toppen av mastene.
 */
export function addRadioTowers(city, bare = new Set()) {
  const { boxes, drums, ground } = city;
  const warn = [];
  const tall = boxes.filter((b) => b[6] === 0 && !bare.has(b) && b[4] - ground > 74 && b[3] - b[0] > 11 && b[5] - b[2] > 11);
  for (let i = 0; i < tall.length; i++) {
    const b = tall[i];
    const cx = (b[0] + b[3]) / 2;
    const cz = (b[2] + b[5]) / 2;
    if (hash(Math.round(cx * 3), Math.round(cz * 5)) > 0.14) continue;
    const top = b[4];
    // Bare der midten av taket er ledig: ikke inn i maskinrom og vanntanker (world/flight-city-roofs.js furnishRoofs).
    if (!roofFree(city, top, cx - 2.2, cz - 2.2, cx + 2.2, cz + 2.2)) continue;
    const h = 18 + 10 * hash(i * 19, 401);
    // Betongsokkel, slank mast oppå sokkelen og en rund parabol/plattform øverst.
    boxes.push([cx - 1.8, top, cz - 1.8, cx + 1.8, top + 3.2, cz + 1.8, 5]);
    boxes.push([cx - 0.3, top + 3.2, cz - 0.3, cx + 0.3, top + h, cz + 0.3, 5]);
    drums.push([cx, cz, 2.2, top + h * 0.62, top + h * 0.62 + 1.2, CONCRETE_DRUM]);
    warn.push([cx, top + h + 0.4, cz]);
  }
  return warn;
}

/**
 * Legger inn tvillingtårn-buer og opphøyd betong-viadukt i byen (world/flight-city.js cityLayout).
 * forbidden(rect): sant hvis [x0, z0, x1, z1] overlapper saler, flyrute, mur eller nærsone.
 */
export function addCityLandmarks(city, opts) {
  addTwinArches(city, opts.forbidden);
  addViaduct(city, opts);
}
